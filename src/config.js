

export const CFG = {
  walkSpeed: 5,         // units per second
  runSpeed: 9,
  groundAccel: 14,      // how fast it reaches target speed (on ground)
  airAccel: 4,          // air control
  jumpForce: 11,
  gravity: 30,
  coyoteTime: 0.12,     // can still jump shortly after leaving a ledge
  jumpBuffer: 0.12,     // pressing jump just before landing still counts
  radius: 0.4,          // size of the player's collision box
  height: 1.8,
  mouseSensitivity: 0.0025,
  talkRange: 3,         // how close you need to be to talk to an NPC
  labelRange: 14,       // NPC names show up within this distance
  textSpeed: 45,        // dialogue typewriter, characters per second
  dayLengthMinutes: 24, // real minutes for a full game day (1 game hour = 1 real minute)
  startHour: 7.5,
  fastForward: 40,      // time speed while fast-forward (T) is on
};
