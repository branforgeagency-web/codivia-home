// The 3D tablet sits inside invisible "slot" boxes placed in the page layout (<SceneSlot name="…" />),
// so it lines up with the content at every screen size. It follows the slot nearest the middle of the
// screen and flies to the next slot as you scroll. Each slot sets the tablet's tilt (radians).
// Every section has a slot, so the tablet travels through the whole page:
// right-side slots turn it toward the text on the left, left-side slots the other way.
export const SLOT_ROTATIONS = {
  hero: [-0.16, -0.42, 0.04],
  manifesto: [-0.12, -0.46, 0.05],
  how: [-0.1, 0.38, 0.02], trial: [-0.08, 0.4, -0.03], explore: [-0.06, 0.38, -0.02], walkthrough: [-0.08, -0.42, 0.03],
  workspace: [0.05, -0.36, 0.02],
  departments: [0.06, -0.38, 0.03],
  demo: [-0.06, -0.4, 0.03],
  pricing: [-0.1, -0.44, 0.04],
  faq: [-0.04, 0.36, -0.02],
  contact: [-0.12, -0.4, 0.04],
}

// Object sizes in scene units (width × height), matched by the slots' aspect ratio.
export const TABLET_SIZE = [4.4, 3.06]
export const HELIX_SIZE = [3, 4]
