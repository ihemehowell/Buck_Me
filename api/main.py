import hmac
import os
import random
import re
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

import jimmy

app = FastAPI(title="Gym API")

Equipment = Literal["dumbbells", "barbell", "pullup_bar", "bands", "kettlebell", "bench"]
Focus = Literal["full", "upper", "lower", "core"]

# (name, body area, equipment needed, unit, amount, form cue)
EXERCISES = [
    ("Push-up", "upper", set(), "reps", 12, "Keep a straight line from head to heels."),
    ("Pike push-up", "upper", set(), "reps", 8, "Hips high, lower your head toward the floor."),
    ("Plank shoulder tap", "upper", set(), "reps", 20, "Keep your hips still."),
    ("Bodyweight squat", "lower", set(), "reps", 15, "Knees track over toes, chest up."),
    ("Reverse lunge", "lower", set(), "reps", 16, "Step back and drop the rear knee gently."),
    ("Glute bridge", "lower", set(), "reps", 15, "Squeeze glutes at the top."),
    ("Plank", "core", set(), "seconds", 40, "Brace your stomach and breathe."),
    ("Dead bug", "core", set(), "reps", 16, "Press your lower back into the floor."),
    ("Mountain climber", "core", set(), "seconds", 30, "Shoulders over wrists."),
    ("Wall push-up", "upper", set(), "reps", 12, "Keep your body in one line."),
    ("Knee push-up", "upper", set(), "reps", 10, "Keep your hips in line with your shoulders."),
    ("Prone Y raise", "upper", set(), "reps", 12, "Lift gently, without straining your neck."),
    ("Diamond push-up", "upper", set(), "reps", 10, "Keep your elbows close."),
    ("Calf raise", "lower", set(), "reps", 15, "Move slowly and hold a wall if needed."),
    ("Side-lying leg raise", "lower", set(), "reps", 16, "Keep your hips stacked."),
    ("Jump squat", "lower", set(), "reps", 12, "Land softly."),
    ("Bird dog", "core", set(), "reps", 12, "Keep your hips level."),
    ("Crunch", "core", set(), "reps", 15, "Don't pull on your neck."),
    ("Hollow hold", "core", set(), "seconds", 30, "Press your lower back into the floor."),
    ("Dumbbell row", "upper", {"dumbbells"}, "reps", 10, "Pull your elbow toward your hip."),
    ("Dumbbell shoulder press", "upper", {"dumbbells"}, "reps", 10, "Don't arch your lower back."),
    ("Dumbbell bench press", "upper", {"dumbbells", "bench"}, "reps", 10, "Feet planted, lower with control."),
    ("Goblet squat", "lower", {"dumbbells"}, "reps", 12, "Hold the weight close to your chest."),
    ("Barbell deadlift", "lower", {"barbell"}, "reps", 6, "Flat back, bar close to your legs."),
    ("Barbell row", "upper", {"barbell"}, "reps", 8, "Hinge and hold your torso steady."),
    ("Pull-up", "upper", {"pullup_bar"}, "reps", 6, "Start from a full hang."),
    ("Hanging knee raise", "core", {"pullup_bar"}, "reps", 10, "Avoid swinging."),
    ("Band pull-apart", "upper", {"bands"}, "reps", 15, "Arms straight, squeeze shoulder blades."),
    ("Band good morning", "lower", {"bands"}, "reps", 15, "Push your hips back."),
    ("Kettlebell swing", "lower", {"kettlebell"}, "reps", 15, "Drive with hips, not arms."),
]

# Step-by-step instructions, by exercise name.
HOWTO = {
    'Push-up': ['Hands under shoulders, legs straight behind you.', 'Lower your chest until it is just above the floor.', 'Push back up without letting your hips sag.'],
    'Pike push-up': ['From a push-up position, walk your feet in and lift your hips.', 'Bend your elbows and lower your head toward the floor.', 'Press back up until your arms are straight.'],
    'Plank shoulder tap': ['Start in a push-up position with feet wide.', 'Lift one hand and tap the opposite shoulder.', 'Put it down and switch sides without rocking.'],
    'Bodyweight squat': ['Stand with feet shoulder-width apart.', 'Sit your hips back and down until your thighs are near level.', 'Drive through your whole foot to stand.'],
    'Reverse lunge': ['Stand tall with feet hip-width apart.', 'Step one foot back and lower until both knees are bent.', 'Push through the front foot to return, then switch legs.'],
    'Glute bridge': ['Lie on your back, knees bent and feet flat.', 'Lift your hips until your body is straight from shoulders to knees.', 'Pause, then lower slowly.'],
    'Plank': ['Rest on your forearms with elbows under shoulders.', 'Step your feet back so your body forms a straight line.', 'Hold, breathing steadily, without letting your hips drop.'],
    'Dead bug': ['Lie on your back, arms up and knees bent above your hips.', 'Lower one arm and the opposite leg toward the floor.', 'Return and switch sides, keeping your lower back down.'],
    'Mountain climber': ['Start in a push-up position.', 'Drive one knee toward your chest.', 'Switch legs quickly while your shoulders stay over your wrists.'],
    'Dumbbell row': ['Hinge forward with a flat back, weights hanging.', 'Pull the dumbbells toward your hips.', 'Lower them until your arms are straight.'],
    'Dumbbell shoulder press': ['Hold the dumbbells at shoulder height, stomach tight.', 'Press them overhead until your arms are straight.', 'Lower them back to your shoulders with control.'],
    'Dumbbell bench press': ['Lie on the bench, dumbbells over your chest, feet flat.', 'Lower them until your elbows are about level with the bench.', 'Press back up.'],
    'Goblet squat': ['Hold one dumbbell upright against your chest.', 'Squat down between your knees with your chest up.', 'Stand by pushing through your feet.'],
    'Barbell deadlift': ['Stand with the bar over mid-foot and grip it just outside your legs.', 'Flatten your back and brace your stomach.', 'Stand up with the bar close to your legs, then lower it the same way.'],
    'Barbell row': ['Hold the bar and hinge forward with a flat back.', 'Pull the bar to your lower ribs.', 'Lower it until your arms are straight.'],
    'Pull-up': ['Hang from the bar with hands just wider than your shoulders.', 'Pull until your chin clears the bar.', 'Lower all the way to a full hang.'],
    'Hanging knee raise': ['Hang from the bar with straight arms.', 'Lift your knees to hip height or higher.', 'Lower slowly without swinging.'],
    'Band pull-apart': ['Hold the band in front of you with straight arms.', 'Pull your hands apart until the band touches your chest.', 'Return slowly.'],
    'Band good morning': ['Stand on the band and loop the other end behind your neck.', 'Push your hips back with a flat back.', 'Squeeze your glutes to stand up.'],
    'Kettlebell swing': ['Stand with feet wide and the kettlebell just ahead of you.', 'Hike it back between your legs.', 'Snap your hips forward to swing it to chest height.'],
    'Wall push-up': ["Stand an arm's length from a wall, hands at shoulder height.", 'Bend your elbows to bring your chest toward the wall.', 'Push back until your arms are straight.'],
    'Knee push-up': ['Start on your knees with hands under your shoulders.', 'Lower your chest toward the floor.', 'Push back up.'],
    'Prone Y raise': ['Lie face down with your arms overhead in a Y shape.', 'Lift your arms a little off the floor.', 'Pause, then lower them.'],
    'Diamond push-up': ['Put your hands together under your chest.', 'Lower until your chest nearly touches your hands.', 'Press back up.'],
    'Calf raise': ['Stand with feet hip-width apart.', 'Rise onto the balls of your feet.', 'Lower your heels slowly.'],
    'Side-lying leg raise': ['Lie on one side with your legs straight.', 'Raise the top leg without rolling back.', 'Lower it slowly, then switch sides halfway.'],
    'Jump squat': ['Stand with feet shoulder-width apart.', 'Squat, then jump straight up.', 'Land on soft knees and go into the next squat.'],
    'Bird dog': ['Start on your hands and knees.', 'Reach one arm and the opposite leg out straight.', 'Return and switch sides.'],
    'Crunch': ['Lie on your back with knees bent.', 'Lift your shoulders off the floor.', 'Lower slowly.'],
    'Hollow hold': ['Lie on your back with arms overhead.', 'Lift your shoulders and legs just off the floor.', 'Hold while breathing.'],
}

# What each exercise trains, so the AI can match it to a goal.
TRAINS = {
    "Push-up": "chest, triceps",
    "Pike push-up": "shoulders, triceps",
    "Plank shoulder tap": "shoulders, core stability",
    "Wall push-up": "chest, triceps, very easy",
    "Knee push-up": "chest, triceps, easy",
    "Prone Y raise": "upper back, rear shoulders",
    "Diamond push-up": "triceps, chest",
    "Bodyweight squat": "thighs, glutes",
    "Reverse lunge": "thighs, glutes, balance",
    "Glute bridge": "glutes, hamstrings",
    "Calf raise": "calves",
    "Side-lying leg raise": "outer hips",
    "Jump squat": "leg power, cardio",
    "Plank": "whole core, static",
    "Dead bug": "deep abs, control",
    "Mountain climber": "abs, cardio",
    "Bird dog": "lower back, balance",
    "Crunch": "upper abs",
    "Hollow hold": "abs, static",
    "Dumbbell row": "back, biceps",
    "Dumbbell shoulder press": "shoulders, triceps",
    "Dumbbell bench press": "chest, triceps",
    "Goblet squat": "thighs, glutes",
    "Barbell deadlift": "hamstrings, glutes, back",
    "Barbell row": "back, biceps",
    "Pull-up": "back, biceps",
    "Hanging knee raise": "lower abs, grip",
    "Band pull-apart": "upper back, rear shoulders",
    "Band good morning": "hamstrings, lower back",
    "Kettlebell swing": "glutes, hamstrings, cardio",
}

LEVELS = {"beginner": 1, "intermediate": 2, "expert": 3}
# Exercises not listed here suit every level.
MIN_LEVEL = {name: 2 for name in (
    "Push-up", "Pike push-up", "Mountain climber", "Pull-up", "Hanging knee raise",
    "Barbell deadlift", "Barbell row", "Kettlebell swing",
)} | {"Diamond push-up": 3, "Jump squat": 3, "Hollow hold": 3}
MAX_LEVEL = {"Wall push-up": 1, "Knee push-up": 1, "Side-lying leg raise": 2, "Bird dog": 2, "Prone Y raise": 2}

# Left out when someone asks to go easy on an area. This is not medical advice.
AVOID = {
    "knees": {"Bodyweight squat", "Reverse lunge", "Jump squat", "Goblet squat", "Mountain climber", "Kettlebell swing"},
    "shoulders": {
        "Wall push-up", "Knee push-up", "Push-up", "Diamond push-up", "Pike push-up", "Prone Y raise",
        "Plank shoulder tap", "Plank", "Bird dog", "Mountain climber", "Dumbbell shoulder press",
        "Dumbbell bench press", "Pull-up", "Hanging knee raise", "Band pull-apart", "Kettlebell swing",
    },
    "lower_back": {
        "Barbell deadlift", "Barbell row", "Dumbbell row", "Band good morning", "Kettlebell swing",
        "Hollow hold", "Jump squat", "Hanging knee raise", "Mountain climber", "Crunch",
    },
}
REPS = {1: 0.7, 2: 1.0, 3: 1.3}
REST = {1: 75, 2: 60, 3: 45}
EXTRA_REST = {"under_40": 0, "40_59": 15, "60_plus": 30}


class WorkoutRequest(BaseModel):
    equipment: list[Equipment] = Field([], max_length=6)
    focus: Focus = "full"
    minutes: int = Field(30, ge=10, le=90)
    goal: str = Field("", max_length=200)
    level: Literal["beginner", "intermediate", "expert"] = "intermediate"
    age: Literal["under_40", "40_59", "60_plus"] = "under_40"
    limits: list[Literal["knees", "shoulders", "lower_back"]] = Field([], max_length=3)


AREAS = ("lower", "upper", "core")

GEAR_WORDS = {
    "barbell": r"barbell", "dumbbells": r"dumbbell", "kettlebell": r"kettlebell",
    "bands": r"\bbands?\b", "pullup_bar": r"pull-?up bar", "bench": r"\bbench\b",
}
HURT = re.compile(r"\b(pain|painful|hurts?|hurting|injur\w*|sore)\b", re.I)
HURT_NOTE = "If something hurts, don't train through it. Ask a doctor or physiotherapist first."


def check_tip(tip: str, picked: list) -> str:
    """Drop a tip that talks about equipment this workout doesn't use."""
    used = set().union(*(e[2] for e in picked))
    wrong = any(re.search(rx, tip, re.I) for gear, rx in GEAR_WORDS.items() if gear not in used)
    return "" if wrong else tip


def describe(e) -> str:
    name, area, gear = e[0], e[1], e[2]
    uses = ", ".join(sorted(gear)).replace("_", " ") or "no equipment"
    return f"{name} | {area} body | {TRAINS[name]} | {uses}"


def balance(picked: list, pool: list) -> list:
    """Full body must cover every area available, whatever the AI chose."""
    picked = list(picked)
    for area in AREAS:
        spare = [e for e in pool if e[1] == area]
        if spare and not any(e[1] == area for e in picked):
            busiest = max(AREAS, key=lambda a: sum(e[1] == a for e in picked))
            last = max(i for i, e in enumerate(picked) if e[1] == busiest)
            picked[last] = spare[0]
    # Alternate areas so the same muscles aren't worked back to back.
    groups = [[e for e in picked if e[1] == a] for a in AREAS]
    return [g[i] for i in range(len(picked)) for g in groups if i < len(g)]


def require_key(x_api_key: str = Header("")):
    """Only the web app, which knows the secret, may call this."""
    secret = os.getenv("API_SECRET")
    if not secret:
        if os.getenv("VERCEL"):  # never run open once deployed
            raise HTTPException(503, "API_SECRET is not set")
        return
    if not hmac.compare_digest(x_api_key.encode(), secret.encode()):
        raise HTTPException(401, "Not allowed")


@app.post("/api/workout", dependencies=[Depends(require_key)])
def generate(req: WorkoutRequest):
    owned = set(req.equipment)
    level = LEVELS[req.level]
    avoid = set().union(*(AVOID[a] for a in req.limits))
    pool = [
        e for e in EXERCISES
        if e[2] <= owned
        and (req.focus == "full" or e[1] == req.focus)
        and MIN_LEVEL.get(e[0], 1) <= level <= MAX_LEVEL.get(e[0], 3)
        and e[0] not in avoid
    ]
    if not pool:
        raise HTTPException(422, "No exercises fit those choices")
    random.shuffle(pool)
    # Exercises that use the person's gear come first.
    pool.sort(key=lambda e: not e[2])

    count = min(len(pool), max(3, min(8, req.minutes // 6)))
    if req.focus == "full":
        # Take turns between body areas so none is left out.
        areas = [[e for e in pool if e[1] == a] for a in ("lower", "upper", "core")]
        picked = []
        while len(picked) < count:
            for group in areas:
                if group and len(picked) < count:
                    picked.append(group.pop(0))
    else:
        picked = pool[:count]

    # Let Jimmy choose from what this person can do; keep the rule-based pick if it fails.
    source, tip = "rules", ""
    try:
        # Only the level and goal go to Jimmy. Age and sore areas stay here.
        numbers, tip = jimmy.pick([describe(e) for e in pool], req.level, req.goal, req.focus, count)
        picked = [pool[i] for i in numbers]
        if req.focus == "full":
            picked = balance(picked, pool)
        tip = check_tip(tip, picked)
        source = "jimmy"
    except Exception as err:
        print(f"Jimmy unavailable, using rules: {err}")

    # Fixed wording for pain, whatever the AI said or if it was unavailable.
    if HURT.search(req.goal):
        tip = HURT_NOTE

    # About 2 minutes per set, including rest.
    sets = max(2, min(5, round(req.minutes / (2 * len(picked)))))
    sets = min(sets, 3) if level == 1 else min(sets + 1, 6) if level == 3 else sets
    return {
        "sets": sets,
        "rest": REST[level] + EXTRA_REST[req.age],
        "source": source,
        "tip": tip,
        "exercises": [
            {"name": n, "area": a, "unit": u, "amount": round(q * REPS[level]), "cue": c, "steps": HOWTO[n]}
            for n, a, _, u, q, c in picked
        ],
    }