// How much ground a stone giant needs. For the layout, which has to know before anything is carved.
export const REACH = 1.04; // radius of the paving for a stone one wide
export const FEW = 3; // up to so many agents a young giant is enough
/** how wide the stone of an island with n agents is */
export const stoneOf = (n) => (n <= FEW ? 2.1 + 0.16 * n : Math.max(2.85, Math.min(6.4, 2.3 + 0.28 * Math.sqrt(n))));
export const roomOf = (n) => stoneOf(n) * (n <= FEW ? 0.72 : REACH);

// Every tribe, a project inside a project, has a carved stone of its own among its people once there are enough of them to need one.
export const TRIBE = 3;
export const tribeOf = (n) => Math.min(2.3, 1.55 + 0.11 * Math.sqrt(n)); // how wide it is
