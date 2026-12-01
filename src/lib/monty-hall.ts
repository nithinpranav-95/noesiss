export const DOORS = 3;

/** Host opens a goat door that is neither the pick nor the car. */
export function hostOpens(pick: number, car: number, rand: () => number = Math.random): number {
  const options = [0, 1, 2].filter((d) => d !== pick && d !== car);
  return options[Math.floor(rand() * options.length)] ?? options[0]!;
}

export function switchTarget(pick: number, opened: number): number {
  return [0, 1, 2].find((d) => d !== pick && d !== opened)!;
}

export function simulate(rounds: number, rand: () => number = Math.random) {
  let stayWins = 0, switchWins = 0;
  for (let i = 0; i < rounds; i++) {
    const car = Math.floor(rand() * 3), pick = Math.floor(rand() * 3);
    const opened = hostOpens(pick, car, rand);
    if (pick === car) stayWins++;
    if (switchTarget(pick, opened) === car) switchWins++;
  }
  return { stayWins, switchWins };
}
