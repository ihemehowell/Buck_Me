import { useSyncExternalStore } from "react";

type Move = { name: string; unit: "reps" | "seconds"; amount: number; cue: string; steps: string[] };
export type Ladder = { id: "push" | "pull" | "dips" | "legs" | "core"; title: string; needs?: "bar" | "dipbars"; skipFor: string; moves: Move[] };

const move = (name: string, amount: number, cue: string, steps: string[], unit: Move["unit"] = "reps"): Move => ({ name, unit, amount, cue, steps });

// Each ladder runs from easiest to hardest.
export const LADDERS: Ladder[] = [
  {
    id: "push", title: "Push", skipFor: "shoulders",
    moves: [
      move("Wall push-up", 12, "Keep your body in one line.", ["Stand an arm's length from a wall, hands at shoulder height.", "Bend your elbows to bring your chest to the wall.", "Push back until your arms are straight."]),
      move("Incline push-up", 10, "The higher your hands, the easier it is.", ["Put your hands on a sturdy table or step.", "Lower your chest to the edge.", "Push back up in a straight line."]),
      move("Knee push-up", 10, "Keep your hips in line with your shoulders.", ["Start on your knees with hands under your shoulders.", "Lower your chest toward the floor.", "Push back up."]),
      move("Push-up", 10, "Don't let your hips sag.", ["Hands under shoulders, legs straight behind you.", "Lower your chest to just above the floor.", "Push back up."]),
      move("Diamond push-up", 8, "Keep your elbows close.", ["Put your hands together under your chest.", "Lower until your chest nearly touches your hands.", "Press back up."]),
      move("Archer push-up", 8, "Alternate sides, 4 each.", ["Set your hands much wider than your shoulders.", "Lower toward one hand, keeping the other arm straight.", "Push back to the middle and switch sides."]),
    ],
  },
  {
    id: "pull", title: "Pull", needs: "bar", skipFor: "shoulders",
    moves: [
      move("Dead hang", 20, "Keep your shoulders active.", ["Grip the bar just wider than your shoulders.", "Hang with straight arms.", "Breathe and hold."], "seconds"),
      move("Scapular pull-up", 8, "Arms stay straight.", ["Hang with straight arms.", "Pull your shoulder blades down to lift yourself slightly.", "Relax back to the hang."]),
      move("Negative pull-up", 4, "Take 3 to 5 seconds to lower.", ["Step or jump until your chin is above the bar.", "Lower yourself as slowly as you can.", "Stand back up for the next rep."]),
      move("Pull-up", 5, "Start from a full hang.", ["Hang with hands just wider than your shoulders.", "Pull until your chin clears the bar.", "Lower all the way down."]),
      move("Chest-to-bar pull-up", 4, "Drive your elbows down and back.", ["Hang with a firm grip.", "Pull until your upper chest reaches the bar.", "Lower with control."]),
    ],
  },
  {
    id: "dips", title: "Dips", needs: "dipbars", skipFor: "shoulders",
    moves: [
      move("Support hold", 20, "Push your shoulders down.", ["Grip the dip bars and lift yourself up.", "Lock your arms straight.", "Hold still."], "seconds"),
      move("Negative dip", 4, "Take 3 to 5 seconds to lower.", ["Start at the top with straight arms.", "Lower slowly until your elbows are at a right angle.", "Put your feet down and start again."]),
      move("Parallel bar dip", 6, "Go only as deep as feels comfortable.", ["Start at the top with straight arms.", "Bend your elbows to a right angle.", "Press back up."]),
    ],
  },
  {
    id: "legs", title: "Legs", skipFor: "knees",
    moves: [
      move("Bodyweight squat", 15, "Knees track over toes.", ["Stand with feet shoulder-width apart.", "Sit your hips back and down.", "Drive through your whole foot to stand."]),
      move("Reverse lunge", 16, "Alternate legs, 8 each.", ["Stand tall.", "Step one foot back and bend both knees.", "Push through the front foot to return."]),
      move("Bulgarian split squat", 16, "8 each leg.", ["Rest your back foot on a sturdy chair or step.", "Lower your back knee toward the floor.", "Stand up through your front foot."]),
      move("Assisted pistol squat", 10, "5 each leg.", ["Hold a door frame or post.", "Lift one leg and squat on the other.", "Stand up, using your hands as little as you can."]),
      move("Pistol squat", 8, "4 each leg.", ["Stand on one leg with the other held forward.", "Squat as low as you can with control.", "Drive back up."]),
    ],
  },
  {
    id: "core", title: "Core", skipFor: "lower_back",
    moves: [
      move("Dead bug", 12, "Press your lower back into the floor.", ["Lie on your back, arms up and knees above hips.", "Lower one arm and the opposite leg.", "Return and switch sides."]),
      move("Plank", 30, "Brace your stomach and breathe.", ["Rest on your forearms, elbows under shoulders.", "Make a straight line from head to heels.", "Hold."], "seconds"),
      move("Hollow hold", 20, "Keep your lower back down.", ["Lie on your back with arms overhead.", "Lift your shoulders and legs just off the floor.", "Hold while breathing."], "seconds"),
      move("Lying leg raise", 10, "Stop before your back lifts.", ["Lie flat with legs straight.", "Raise your legs until they point up.", "Lower them slowly."]),
      move("V-up", 8, "Move with control.", ["Lie flat with arms overhead.", "Lift your legs and upper body to touch in the middle.", "Lower slowly."]),
    ],
  },
];

const START = { beginner: 0, intermediate: 2, expert: 3 };

export type Choices = { bar?: boolean; dipbars?: boolean; push?: number; pull?: number; dips?: number; legs?: number; core?: number };

export function stepFor(ladder: Ladder, choices: Choices, level: keyof typeof START) {
  return Math.min(ladder.moves.length - 1, Math.max(0, choices[ladder.id] ?? START[level]));
}

// Where each person is on each ladder, kept on this device.
const KEY = "calisthenics";
const EMPTY: Choices = {};
let cache: Choices | null = null;
const listeners = new Set<() => void>();

function read(): Choices {
  if (!cache) {
    try {
      cache = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    } catch {
      cache = EMPTY;
    }
  }
  return cache!;
}

export function choose(change: Choices) {
  cache = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {}
  listeners.forEach((l) => l());
}

export function useChoices() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    read,
    () => EMPTY,
  );
}
