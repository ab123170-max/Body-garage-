import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { AnimationKey } from '../shared/types.ts';

interface Pose {
  head: [number, number];
  shoulder: [number, number];
  elbowL: [number, number];
  handL: [number, number];
  elbowR: [number, number];
  handR: [number, number];
  hip: [number, number];
  kneeL: [number, number];
  footL: [number, number];
  kneeR: [number, number];
  footR: [number, number];
  phaseLabel: string;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPoint(p1: [number, number], p2: [number, number], t: number): [number, number] {
  return [lerp(p1[0], p2[0], t), lerp(p1[1], p2[1], t)];
}

function interpolatePose(a: Pose, b: Pose, t: number): Pose {
  return {
    head: lerpPoint(a.head, b.head, t),
    shoulder: lerpPoint(a.shoulder, b.shoulder, t),
    elbowL: lerpPoint(a.elbowL, b.elbowL, t),
    handL: lerpPoint(a.handL, b.handL, t),
    elbowR: lerpPoint(a.elbowR, b.elbowR, t),
    handR: lerpPoint(a.handR, b.handR, t),
    hip: lerpPoint(a.hip, b.hip, t),
    kneeL: lerpPoint(a.kneeL, b.kneeL, t),
    footL: lerpPoint(a.footL, b.footL, t),
    kneeR: lerpPoint(a.kneeR, b.kneeR, t),
    footR: lerpPoint(a.footR, b.footR, t),
    phaseLabel: t < 0.5 ? a.phaseLabel : b.phaseLabel,
  };
}

// Each exercise has bespoke biomechanical start & peak poses (240x180 coordinate space)
const POSE_LIBRARY: Record<AnimationKey, [Pose, Pose]> = {
  barbell_squat: [
    {
      head: [120, 32], shoulder: [120, 48], elbowL: [104, 56], handL: [98, 46],
      elbowR: [136, 56], handR: [142, 46], hip: [118, 92], kneeL: [110, 128],
      footL: [108, 162], kneeR: [128, 128], footR: [132, 162], phaseLabel: 'Braced Top',
    },
    {
      head: [126, 68], shoulder: [120, 84], elbowL: [104, 92], handL: [98, 82],
      elbowR: [136, 92], handR: [142, 82], hip: [96, 122], kneeL: [130, 124],
      footL: [108, 162], kneeR: [138, 126], footR: [132, 162], phaseLabel: 'Parallel Depth',
    },
  ],
  barbell_bench_press: [
    {
      head: [70, 110], shoulder: [92, 114], elbowL: [94, 86], handL: [96, 60],
      elbowR: [102, 86], handR: [102, 60], hip: [142, 116], kneeL: [168, 124],
      footL: [174, 160], kneeR: [174, 124], footR: [180, 160], phaseLabel: 'Lockout',
    },
    {
      head: [70, 110], shoulder: [92, 114], elbowL: [84, 128], handL: [96, 102],
      elbowR: [108, 128], handR: [102, 102], hip: [142, 116], kneeL: [168, 124],
      footL: [174, 160], kneeR: [174, 124], footR: [180, 160], phaseLabel: 'Chest Touch',
    },
  ],
  incline_press: [
    {
      head: [82, 74], shoulder: [98, 92], elbowL: [108, 72], handL: [112, 48],
      elbowR: [116, 72], handR: [118, 48], hip: [138, 124], kneeL: [168, 128],
      footL: [174, 160], kneeR: [174, 128], footR: [180, 160], phaseLabel: 'Upper Chest Lockout',
    },
    {
      head: [82, 74], shoulder: [98, 92], elbowL: [90, 112], handL: [106, 84],
      elbowR: [112, 112], handR: [114, 84], hip: [138, 124], kneeL: [168, 128],
      footL: [174, 160], kneeR: [174, 128], footR: [180, 160], phaseLabel: '30° Stretch',
    },
  ],
  chest_fly: [
    {
      head: [120, 36], shoulder: [120, 54], elbowL: [82, 56], handL: [56, 62],
      elbowR: [158, 56], handR: [184, 62], hip: [120, 96], kneeL: [112, 130],
      footL: [112, 162], kneeR: [128, 130], footR: [128, 162], phaseLabel: 'Wide Stretch Arc',
    },
    {
      head: [120, 36], shoulder: [120, 54], elbowL: [102, 58], handL: [116, 56],
      elbowR: [138, 58], handR: [124, 56], hip: [120, 96], kneeL: [112, 130],
      footL: [112, 162], kneeR: [128, 130], footR: [128, 162], phaseLabel: 'Pec Peak Squeeze',
    },
  ],
  barbell_deadlift: [
    {
      head: [142, 74], shoulder: [128, 88], elbowL: [126, 116], handL: [126, 146],
      elbowR: [134, 116], handR: [134, 146], hip: [86, 102], kneeL: [116, 126],
      footL: [114, 162], kneeR: [124, 126], footR: [126, 162], phaseLabel: 'Hinge Setup',
    },
    {
      head: [120, 32], shoulder: [120, 48], elbowL: [114, 78], handL: [116, 104],
      elbowR: [126, 78], handR: [124, 104], hip: [118, 92], kneeL: [114, 128],
      footL: [114, 162], kneeR: [124, 128], footR: [126, 162], phaseLabel: 'Hip Lockout',
    },
  ],
  overhead_press: [
    {
      head: [120, 36], shoulder: [120, 54], elbowL: [106, 72], handL: [104, 52],
      elbowR: [134, 72], handR: [136, 52], hip: [120, 96], kneeL: [112, 130],
      footL: [112, 162], kneeR: [128, 130], footR: [128, 162], phaseLabel: 'Rack Position',
    },
    {
      head: [120, 36], shoulder: [120, 54], elbowL: [108, 34], handL: [106, 16],
      elbowR: [132, 34], handR: [134, 16], hip: [120, 96], kneeL: [112, 130],
      footL: [112, 162], kneeR: [128, 130], footR: [128, 162], phaseLabel: 'Overhead Lock',
    },
  ],
  lateral_raise: [
    {
      head: [120, 34], shoulder: [120, 52], elbowL: [108, 78], handL: [104, 104],
      elbowR: [132, 78], handR: [136, 104], hip: [120, 96], kneeL: [112, 130],
      footL: [112, 162], kneeR: [128, 130], footR: [128, 162], phaseLabel: 'Scapular Plane Start',
    },
    {
      head: [120, 34], shoulder: [120, 52], elbowL: [86, 52], handL: [62, 54],
      elbowR: [154, 52], handR: [178, 54], hip: [120, 96], kneeL: [112, 130],
      footL: [112, 162], kneeR: [128, 130], footR: [128, 162], phaseLabel: 'Shoulder-Height Sweep',
    },
  ],
  face_pull: [
    {
      head: [104, 38], shoulder: [108, 56], elbowL: [136, 56], handL: [164, 54],
      elbowR: [140, 60], handR: [166, 58], hip: [104, 98], kneeL: [98, 130],
      footL: [94, 162], kneeR: [114, 130], footR: [116, 162], phaseLabel: 'Extended Reach',
    },
    {
      head: [104, 38], shoulder: [108, 56], elbowL: [96, 46], handL: [104, 34],
      elbowR: [122, 50], handR: [114, 38], hip: [104, 98], kneeL: [98, 130],
      footL: [94, 162], kneeR: [114, 130], footR: [116, 162], phaseLabel: 'External Rotation Pull',
    },
  ],
  dumbbell_shrug: [
    {
      head: [120, 34], shoulder: [120, 54], elbowL: [104, 80], handL: [102, 108],
      elbowR: [136, 80], handR: [138, 108], hip: [120, 96], kneeL: [112, 130],
      footL: [112, 162], kneeR: [128, 130], footR: [128, 162], phaseLabel: 'Trap Stretch',
    },
    {
      head: [120, 34], shoulder: [120, 44], elbowL: [104, 70], handL: [102, 98],
      elbowR: [136, 70], handR: [138, 98], hip: [120, 96], kneeL: [112, 130],
      footL: [112, 162], kneeR: [128, 130], footR: [128, 162], phaseLabel: 'Elevated Trap Hold',
    },
  ],
  triceps_pushdown: [
    {
      head: [110, 34], shoulder: [112, 52], elbowL: [116, 78], handL: [132, 66],
      elbowR: [120, 80], handR: [136, 68], hip: [108, 96], kneeL: [102, 130],
      footL: [102, 162], kneeR: [116, 130], footR: [116, 162], phaseLabel: '90° Hinge Top',
    },
    {
      head: [110, 34], shoulder: [112, 52], elbowL: [116, 78], handL: [120, 108],
      elbowR: [120, 80], handR: [124, 110], hip: [108, 96], kneeL: [102, 130],
      footL: [102, 162], kneeR: [116, 130], footR: [116, 162], phaseLabel: 'Full Elbow Lockout',
    },
  ],
  overhead_triceps_ext: [
    {
      head: [120, 40], shoulder: [120, 58], elbowL: [110, 34], handL: [112, 52],
      elbowR: [130, 34], handR: [128, 52], hip: [120, 100], kneeL: [112, 132],
      footL: [112, 162], kneeR: [128, 132], footR: [128, 162], phaseLabel: 'Deep Long-Head Stretch',
    },
    {
      head: [120, 40], shoulder: [120, 58], elbowL: [110, 34], handL: [114, 14],
      elbowR: [130, 34], handR: [126, 14], hip: [120, 100], kneeL: [112, 132],
      footL: [112, 162], kneeR: [128, 132], footR: [128, 162], phaseLabel: 'Overhead Extension',
    },
  ],
  seated_cable_row: [
    {
      head: [98, 56], shoulder: [102, 74], elbowL: [130, 82], handL: [158, 86],
      elbowR: [134, 86], handR: [162, 90], hip: [96, 120], kneeL: [130, 128],
      footL: [164, 136], kneeR: [134, 132], footR: [166, 140], phaseLabel: 'Scapular Protraction',
    },
    {
      head: [94, 54], shoulder: [94, 72], elbowL: [72, 84], handL: [104, 92],
      elbowR: [76, 88], handR: [108, 96], hip: [96, 120], kneeL: [130, 128],
      footL: [164, 136], kneeR: [134, 132], footR: [166, 140], phaseLabel: 'Mid-Back Squeeze',
    },
  ],
  pull_up: [
    {
      head: [120, 62], shoulder: [120, 78], elbowL: [102, 50], handL: [96, 24],
      elbowR: [138, 50], handR: [144, 24], hip: [120, 120], kneeL: [114, 146],
      footL: [116, 168], kneeR: [126, 146], footR: [124, 168], phaseLabel: 'Active Hang',
    },
    {
      head: [120, 22], shoulder: [120, 38], elbowL: [92, 56], handL: [96, 24],
      elbowR: [148, 56], handR: [144, 24], hip: [120, 82], kneeL: [114, 112],
      footL: [116, 140], kneeR: [126, 112], footR: [124, 140], phaseLabel: 'Chin Over Bar',
    },
  ],
  push_up: [
    {
      head: [168, 96], shoulder: [152, 108], elbowL: [148, 132], handL: [148, 156],
      elbowR: [158, 132], handR: [158, 156], hip: [104, 124], kneeL: [72, 140],
      footL: [46, 156], kneeR: [76, 140], footR: [50, 156], phaseLabel: 'Top Plank',
    },
    {
      head: [170, 124], shoulder: [152, 134], elbowL: [134, 126], handL: [148, 156],
      elbowR: [144, 126], handR: [158, 156], hip: [104, 140], kneeL: [72, 148],
      footL: [46, 156], kneeR: [76, 148], footR: [50, 156], phaseLabel: 'Chest Low',
    },
  ],
  dip_parallel: [
    {
      head: [122, 34], shoulder: [120, 50], elbowL: [104, 72], handL: [102, 96],
      elbowR: [136, 72], handR: [138, 96], hip: [118, 94], kneeL: [114, 126],
      footL: [106, 152], kneeR: [124, 126], footR: [116, 152], phaseLabel: 'Support Lockout',
    },
    {
      head: [128, 60], shoulder: [124, 76], elbowL: [96, 72], handL: [102, 96],
      elbowR: [144, 72], handR: [138, 96], hip: [114, 118], kneeL: [110, 144],
      footL: [102, 162], kneeR: [120, 144], footR: [112, 162], phaseLabel: '90° Dip Depth',
    },
  ],
  dumbbell_row: [
    {
      head: [164, 78], shoulder: [146, 86], elbowL: [148, 110], handL: [150, 128],
      elbowR: [144, 116], handR: [144, 144], hip: [96, 94], kneeL: [100, 126],
      footL: [84, 128], kneeR: [86, 132], footR: [82, 162], phaseLabel: 'Lat Stretch',
    },
    {
      head: [164, 78], shoulder: [146, 86], elbowL: [148, 110], handL: [150, 128],
      elbowR: [124, 74], handR: [128, 102], hip: [96, 94], kneeL: [100, 126],
      footL: [84, 128], kneeR: [86, 132], footR: [82, 162], phaseLabel: 'Hip Row Peak',
    },
  ],
  dumbbell_curl: [
    {
      head: [120, 34], shoulder: [120, 52], elbowL: [104, 80], handL: [102, 108],
      elbowR: [136, 80], handR: [138, 108], hip: [120, 96], kneeL: [112, 130],
      footL: [112, 162], kneeR: [128, 130], footR: [128, 162], phaseLabel: 'Full Extension',
    },
    {
      head: [120, 34], shoulder: [120, 52], elbowL: [104, 80], handL: [106, 56],
      elbowR: [136, 80], handR: [134, 56], hip: [120, 96], kneeL: [112, 130],
      footL: [112, 162], kneeR: [128, 130], footR: [128, 162], phaseLabel: 'Supinated Peak',
    },
  ],
  wrist_curl: [
    {
      head: [90, 58], shoulder: [96, 76], elbowL: [114, 104], handL: [146, 112],
      elbowR: [118, 108], handR: [150, 118], hip: [88, 118], kneeL: [124, 112],
      footL: [126, 160], kneeR: [128, 116], footR: [130, 160], phaseLabel: 'Wrist Extension',
    },
    {
      head: [90, 58], shoulder: [96, 76], elbowL: [114, 104], handL: [144, 96],
      elbowR: [118, 108], handR: [148, 100], hip: [88, 118], kneeL: [124, 112],
      footL: [126, 160], kneeR: [128, 116], footR: [130, 160], phaseLabel: 'Forearm Flexion',
    },
  ],
  leg_curl: [
    {
      head: [68, 118], shoulder: [86, 124], elbowL: [84, 146], handL: [76, 158],
      elbowR: [92, 146], handR: [84, 158], hip: [126, 126], kneeL: [156, 128],
      footL: [188, 130], kneeR: [160, 132], footR: [192, 134], phaseLabel: 'Hamstring Stretch',
    },
    {
      head: [68, 118], shoulder: [86, 124], elbowL: [84, 146], handL: [76, 158],
      elbowR: [92, 146], handR: [84, 158], hip: [126, 126], kneeL: [156, 128],
      footL: [136, 98], kneeR: [160, 132], footR: [140, 102], phaseLabel: 'Hamstring Contraction',
    },
  ],
  leg_extension: [
    {
      head: [82, 56], shoulder: [86, 76], elbowL: [92, 98], handL: [96, 118],
      elbowR: [96, 100], handR: [100, 120], hip: [96, 118], kneeL: [134, 118],
      footL: [134, 154], kneeR: [138, 122], footR: [138, 156], phaseLabel: '90° Quad Start',
    },
    {
      head: [82, 56], shoulder: [86, 76], elbowL: [92, 98], handL: [96, 118],
      elbowR: [96, 100], handR: [100, 120], hip: [96, 118], kneeL: [134, 118],
      footL: [172, 118], kneeR: [138, 122], footR: [174, 122], phaseLabel: 'Top Quad Lockout',
    },
  ],
  calf_raise: [
    {
      head: [120, 38], shoulder: [120, 56], elbowL: [106, 82], handL: [104, 108],
      elbowR: [134, 82], handR: [136, 108], hip: [120, 98], kneeL: [114, 130],
      footL: [112, 164], kneeR: [126, 130], footR: [128, 164], phaseLabel: 'Deficit Stretch',
    },
    {
      head: [120, 28], shoulder: [120, 46], elbowL: [106, 72], handL: [104, 98],
      elbowR: [134, 72], handR: [136, 98], hip: [120, 88], kneeL: [114, 120],
      footL: [112, 152], kneeR: [126, 120], footR: [128, 152], phaseLabel: 'Peak Toe Raise',
    },
  ],
  reverse_crunch: [
    {
      head: [66, 148], shoulder: [88, 148], elbowL: [80, 156], handL: [62, 156],
      elbowR: [94, 156], handR: [68, 156], hip: [128, 150], kneeL: [152, 122],
      footL: [176, 140], kneeR: [156, 124], footR: [180, 142], phaseLabel: 'Lowered Base',
    },
    {
      head: [66, 148], shoulder: [88, 148], elbowL: [80, 156], handL: [62, 156],
      elbowR: [94, 156], handR: [68, 156], hip: [122, 130], kneeL: [106, 104],
      footL: [122, 92], kneeR: [110, 106], footR: [126, 94], phaseLabel: 'Pelvic Curl',
    },
  ],
  hanging_leg_raise: [
    {
      head: [120, 50], shoulder: [120, 66], elbowL: [104, 42], handL: [100, 18],
      elbowR: [136, 42], handR: [140, 18], hip: [120, 108], kneeL: [116, 136],
      footL: [116, 162], kneeR: [124, 136], footR: [124, 162], phaseLabel: 'Dead Hang Start',
    },
    {
      head: [120, 50], shoulder: [120, 66], elbowL: [104, 42], handL: [100, 18],
      elbowR: [136, 42], handR: [140, 18], hip: [120, 106], kneeL: [146, 98],
      footL: [172, 88], kneeR: [150, 100], footR: [176, 90], phaseLabel: 'Pelvis Curled High',
    },
  ],
  bicycle_crunch: [
    {
      head: [70, 134], shoulder: [88, 142], elbowL: [74, 122], handL: [66, 132],
      elbowR: [96, 118], handR: [74, 130], hip: [126, 148], kneeL: [118, 116],
      footL: [134, 112], kneeR: [154, 136], footR: [182, 128], phaseLabel: 'Left Oblique Twist',
    },
    {
      head: [70, 134], shoulder: [88, 142], elbowL: [96, 118], handL: [74, 130],
      elbowR: [74, 122], handR: [66, 132], hip: [126, 148], kneeL: [154, 136],
      footL: [182, 128], kneeR: [118, 116], footR: [134, 112], phaseLabel: 'Right Oblique Twist',
    },
  ],
  kettlebell_swing: [
    {
      head: [146, 68], shoulder: [132, 82], elbowL: [124, 104], handL: [112, 124],
      elbowR: [134, 104], handR: [116, 124], hip: [88, 96], kneeL: [114, 130],
      footL: [114, 162], kneeR: [124, 130], footR: [128, 162], phaseLabel: 'Backswing Hinge',
    },
    {
      head: [118, 34], shoulder: [120, 50], elbowL: [146, 54], handL: [170, 58],
      elbowR: [148, 56], handR: [172, 60], hip: [120, 94], kneeL: [116, 128],
      footL: [114, 162], kneeR: [126, 128], footR: [128, 162], phaseLabel: 'Hip Snap Float',
    },
  ],
  burpee: [
    {
      head: [164, 106], shoulder: [150, 114], elbowL: [148, 138], handL: [148, 158],
      elbowR: [156, 138], handR: [156, 158], hip: [102, 126], kneeL: [72, 142],
      footL: [48, 158], kneeR: [76, 142], footR: [52, 158], phaseLabel: 'Plank Base',
    },
    {
      head: [120, 18], shoulder: [120, 34], elbowL: [108, 22], handL: [106, 8],
      elbowR: [132, 22], handR: [134, 8], hip: [120, 78], kneeL: [112, 112],
      footL: [112, 142], kneeR: [128, 112], footR: [128, 142], phaseLabel: 'Explosive Jump',
    },
  ],
  jumping_jack: [
    {
      head: [120, 34], shoulder: [120, 52], elbowL: [108, 76], handL: [106, 98],
      elbowR: [132, 76], handR: [134, 98], hip: [120, 94], kneeL: [116, 128],
      footL: [116, 160], kneeR: [124, 128], footR: [124, 160], phaseLabel: 'Center Return',
    },
    {
      head: [120, 26], shoulder: [120, 44], elbowL: [98, 28], handL: [112, 12],
      elbowR: [142, 28], handR: [128, 12], hip: [120, 86], kneeL: [102, 122],
      footL: [92, 154], kneeR: [138, 122], footR: [148, 154], phaseLabel: 'Overhead Star',
    },
  ],
  mountain_climber: [
    {
      head: [170, 96], shoulder: [154, 108], elbowL: [152, 134], handL: [152, 158],
      elbowR: [160, 134], handR: [160, 158], hip: [104, 122], kneeL: [128, 132],
      footL: [116, 154], kneeR: [74, 140], footR: [48, 158], phaseLabel: 'Left Knee Drive',
    },
    {
      head: [170, 96], shoulder: [154, 108], elbowL: [152, 134], handL: [152, 158],
      elbowR: [160, 134], handR: [160, 158], hip: [104, 122], kneeL: [74, 140],
      footL: [48, 158], kneeR: [128, 132], footR: [116, 154], phaseLabel: 'Right Knee Drive',
    },
  ],
  plank_hold: [
    {
      head: [174, 114], shoulder: [156, 124], elbowL: [154, 154], handL: [174, 154],
      elbowR: [160, 154], handR: [178, 154], hip: [106, 132], kneeL: [74, 142],
      footL: [46, 154], kneeR: [78, 142], footR: [50, 154], phaseLabel: 'Hollow Brace',
    },
    {
      head: [174, 112], shoulder: [156, 122], elbowL: [154, 154], handL: [174, 154],
      elbowR: [160, 154], handR: [178, 154], hip: [106, 130], kneeL: [74, 141],
      footL: [46, 154], kneeR: [78, 141], footR: [50, 154], phaseLabel: 'Isometric Tension',
    },
  ],
  walking_lunge: [
    {
      head: [118, 34], shoulder: [118, 50], elbowL: [104, 76], handL: [102, 100],
      elbowR: [132, 76], handR: [134, 100], hip: [118, 94], kneeL: [114, 128],
      footL: [112, 162], kneeR: [124, 128], footR: [124, 162], phaseLabel: 'Tall Stance',
    },
    {
      head: [124, 58], shoulder: [122, 74], elbowL: [108, 100], handL: [108, 124],
      elbowR: [136, 100], handR: [136, 124], hip: [118, 114], kneeL: [152, 124],
      footL: [154, 162], kneeR: [106, 148], footR: [78, 160], phaseLabel: '90/90 Split Lunge',
    },
  ],
  cable_lat_pulldown: [
    {
      head: [120, 56], shoulder: [120, 72], elbowL: [98, 48], handL: [90, 24],
      elbowR: [142, 48], handR: [150, 24], hip: [120, 114], kneeL: [144, 116],
      footL: [146, 154], kneeR: [148, 116], footR: [150, 154], phaseLabel: 'Overhead Stretch',
    },
    {
      head: [120, 56], shoulder: [120, 72], elbowL: [92, 92], handL: [96, 68],
      elbowR: [148, 92], handR: [144, 68], hip: [120, 114], kneeL: [144, 116],
      footL: [146, 154], kneeR: [148, 116], footR: [150, 154], phaseLabel: 'Collarbone Pull',
    },
  ],
  leg_press_machine: [
    {
      head: [66, 98], shoulder: [80, 114], elbowL: [86, 130], handL: [98, 134],
      elbowR: [92, 130], handR: [104, 134], hip: [116, 134], kneeL: [142, 94],
      footL: [168, 68], kneeR: [148, 96], footR: [174, 72], phaseLabel: 'Near Lockout',
    },
    {
      head: [66, 98], shoulder: [80, 114], elbowL: [86, 130], handL: [98, 134],
      elbowR: [92, 130], handR: [104, 134], hip: [116, 134], kneeL: [114, 92],
      footL: [148, 86], kneeR: [120, 94], footR: [154, 90], phaseLabel: 'Deep Knee Flexion',
    },
  ],
  cat_cow_mobility: [
    {
      head: [166, 94], shoulder: [150, 106], elbowL: [148, 132], handL: [148, 158],
      elbowR: [154, 132], handR: [154, 158], hip: [92, 112], kneeL: [90, 136],
      footL: [62, 158], kneeR: [96, 136], footR: [68, 158], phaseLabel: 'Cow Extension',
    },
    {
      head: [164, 112], shoulder: [148, 94], elbowL: [148, 128], handL: [148, 158],
      elbowR: [154, 128], handR: [154, 158], hip: [92, 102], kneeL: [90, 134],
      footL: [62, 158], kneeR: [96, 134], footR: [68, 158], phaseLabel: 'Cat Arch',
    },
  ],
  downward_dog_yoga: [
    {
      head: [146, 112], shoulder: [142, 102], elbowL: [156, 130], handL: [170, 158],
      elbowR: [160, 130], handR: [174, 158], hip: [112, 62], kneeL: [84, 110],
      footL: [64, 158], kneeR: [88, 112], footR: [70, 152], phaseLabel: 'Left Heel Pedal',
    },
    {
      head: [146, 112], shoulder: [142, 102], elbowL: [156, 130], handL: [170, 158],
      elbowR: [160, 130], handR: [174, 158], hip: [112, 62], kneeL: [86, 112],
      footL: [64, 152], kneeR: [84, 110], footR: [70, 158], phaseLabel: 'Right Heel Pedal',
    },
  ],
  thoracic_rotation: [
    {
      head: [156, 94], shoulder: [144, 108], elbowL: [144, 134], handL: [144, 158],
      elbowR: [128, 124], handR: [148, 100], hip: [92, 112], kneeL: [90, 136],
      footL: [64, 158], kneeR: [96, 136], footR: [70, 158], phaseLabel: 'Thread Closed',
    },
    {
      head: [154, 86], shoulder: [144, 102], elbowL: [144, 132], handL: [144, 158],
      elbowR: [146, 56], handR: [154, 82], hip: [92, 112], kneeL: [90, 136],
      footL: [64, 158], kneeR: [96, 136], footR: [70, 158], phaseLabel: 'Open Thoracic Twist',
    },
  ],
  hamstring_stretch: [
    {
      head: [82, 82], shoulder: [84, 100], elbowL: [94, 116], handL: [108, 126],
      elbowR: [98, 116], handR: [112, 126], hip: [88, 146], kneeL: [128, 148],
      footL: [166, 148], kneeR: [128, 152], footR: [166, 152], phaseLabel: 'Tall Seated Prep',
    },
    {
      head: [128, 106], shoulder: [116, 120], elbowL: [140, 132], handL: [162, 142],
      elbowR: [144, 134], handR: [164, 144], hip: [88, 146], kneeL: [128, 148],
      footL: [166, 148], kneeR: [128, 152], footR: [166, 152], phaseLabel: 'Hip-Hinge Fold',
    },
  ],
  high_knees_cardio: [
    {
      head: [120, 34], shoulder: [120, 52], elbowL: [102, 74], handL: [114, 58],
      elbowR: [136, 74], handR: [142, 92], hip: [120, 94], kneeL: [104, 92],
      footL: [104, 122], kneeR: [126, 130], footR: [126, 162], phaseLabel: 'Left Knee High',
    },
    {
      head: [120, 34], shoulder: [120, 52], elbowL: [104, 74], handL: [98, 92],
      elbowR: [138, 74], handR: [126, 58], hip: [120, 94], kneeL: [114, 130],
      footL: [114, 162], kneeR: [136, 92], footR: [136, 122], phaseLabel: 'Right Knee High',
    },
  ],
};

interface StickmanAnimatorProps {
  animationKey: AnimationKey;
  exerciseName: string;
  compact?: boolean;
}

export const StickmanAnimator: React.FC<StickmanAnimatorProps> = ({
  animationKey,
  exerciseName,
  compact = false,
}) => {
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 1.5>(1);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let startTime: number | null = null;
    const cycleMs = 2200 / speed;

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = (now - startTime) % cycleMs;
      const normalized = (1 - Math.cos((elapsed / cycleMs) * Math.PI * 2)) / 2;
      setProgress(normalized);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, speed, animationKey]);

  const [poseA, poseB] = POSE_LIBRARY[animationKey] || POSE_LIBRARY.push_up;
  const pose = interpolatePose(poseA, poseB, progress);

  const renderEquipment = () => {
    switch (animationKey) {
      case 'barbell_squat':
        return (
          <g>
            <line x1={pose.shoulder[0] - 42} y1={pose.shoulder[1] - 4} x2={pose.shoulder[0] + 42} y2={pose.shoulder[1] - 4} stroke="#059669" strokeWidth="3.5" strokeLinecap="round" />
            <rect x={pose.shoulder[0] - 46} y={pose.shoulder[1] - 16} width="7" height="24" rx="2" fill="#059669" />
            <rect x={pose.shoulder[0] + 39} y={pose.shoulder[1] - 16} width="7" height="24" rx="2" fill="#059669" />
          </g>
        );
      case 'barbell_bench_press':
        return (
          <g>
            <rect x="64" y="120" width="94" height="8" rx="3" fill="currentColor" className="text-slate-400 dark:text-slate-600" />
            <line x1="84" y1="128" x2="84" y2="162" stroke="currentColor" strokeWidth="4" className="text-slate-400 dark:text-slate-600" />
            <line x1="138" y1="128" x2="138" y2="162" stroke="currentColor" strokeWidth="4" className="text-slate-400 dark:text-slate-600" />
            <line x1={pose.handL[0] - 26} y1={pose.handL[1]} x2={pose.handR[0] + 26} y2={pose.handR[1]} stroke="#059669" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx={pose.handL[0] - 26} cy={pose.handL[1]} r="9" fill="#059669" />
            <circle cx={pose.handR[0] + 26} cy={pose.handR[1]} r="9" fill="#059669" />
          </g>
        );
      case 'incline_press':
        return (
          <g>
            <line x1="88" y1="92" x2="144" y2="132" stroke="currentColor" strokeWidth="7" strokeLinecap="round" className="text-slate-400 dark:text-slate-600" />
            <rect x={pose.handL[0] - 9} y={pose.handL[1] - 3} width="18" height="6" rx="2" fill="#059669" />
            <rect x={pose.handR[0] - 9} y={pose.handR[1] - 3} width="18" height="6" rx="2" fill="#059669" />
          </g>
        );
      case 'barbell_deadlift':
        return (
          <g>
            <line x1={pose.handL[0] - 28} y1={pose.handL[1]} x2={pose.handR[0] + 28} y2={pose.handR[1]} stroke="#059669" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx={pose.handL[0] - 28} cy={pose.handL[1]} r="12" fill="none" stroke="#059669" strokeWidth="4" />
            <circle cx={pose.handR[0] + 28} cy={pose.handR[1]} r="12" fill="none" stroke="#059669" strokeWidth="4" />
          </g>
        );
      case 'overhead_press':
        return (
          <g>
            <line x1={pose.handL[0] - 22} y1={pose.handL[1]} x2={pose.handR[0] + 22} y2={pose.handR[1]} stroke="#059669" strokeWidth="3.5" strokeLinecap="round" />
            <rect x={pose.handL[0] - 26} y={pose.handL[1] - 9} width="6" height="18" rx="2" fill="#059669" />
            <rect x={pose.handR[0] + 20} y={pose.handR[1] - 9} width="6" height="18" rx="2" fill="#059669" />
          </g>
        );
      case 'pull_up':
      case 'hanging_leg_raise':
        return (
          <line x1="56" y1="18" x2="184" y2="18" stroke="#059669" strokeWidth="5" strokeLinecap="round" />
        );
      case 'dip_parallel':
        return (
          <g>
            <line x1="78" y1="98" x2="162" y2="98" stroke="#059669" strokeWidth="4" strokeLinecap="round" />
            <line x1="88" y1="98" x2="88" y2="162" stroke="currentColor" strokeWidth="3" className="text-slate-400 dark:text-slate-600" />
            <line x1="152" y1="98" x2="152" y2="162" stroke="currentColor" strokeWidth="3" className="text-slate-400 dark:text-slate-600" />
          </g>
        );
      case 'kettlebell_swing':
        return (
          <g>
            <circle cx={pose.handL[0] + 4} cy={pose.handL[1] + 8} r="8" fill="#059669" />
            <path d={`M ${pose.handL[0] - 2} ${pose.handL[1] + 2} A 6 6 0 0 1 ${pose.handL[0] + 10} ${pose.handL[1] + 2}`} fill="none" stroke="#059669" strokeWidth="2.5" />
          </g>
        );
      case 'dumbbell_row':
        return (
          <g>
            <rect x="92" y="130" width="76" height="7" rx="3" fill="currentColor" className="text-slate-400 dark:text-slate-600" />
            <rect x={pose.handR[0] - 8} y={pose.handR[1] - 3} width="16" height="6" rx="2" fill="#059669" />
          </g>
        );
      case 'dumbbell_curl':
      case 'lateral_raise':
      case 'dumbbell_shrug':
      case 'chest_fly':
      case 'overhead_triceps_ext':
      case 'wrist_curl':
        return (
          <g>
            <rect x={pose.handL[0] - 7} y={pose.handL[1] - 3} width="14" height="6" rx="2" fill="#059669" />
            <rect x={pose.handR[0] - 7} y={pose.handR[1] - 3} width="14" height="6" rx="2" fill="#059669" />
          </g>
        );
      case 'triceps_pushdown':
      case 'face_pull':
      case 'seated_cable_row':
        return (
          <g>
            <line x1="178" y1="16" x2="178" y2="160" stroke="currentColor" strokeWidth="4" className="text-slate-400 dark:text-slate-600" />
            <line x1="178" y1="54" x2={pose.handR[0]} y2={pose.handR[1]} stroke="#059669" strokeWidth="2" strokeDasharray="3 3" />
          </g>
        );
      case 'cable_lat_pulldown':
        return (
          <g>
            <line x1="120" y1="8" x2="120" y2={pose.handL[1] - 4} stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" className="text-emerald-500/70" />
            <line x1={pose.handL[0] - 12} y1={pose.handL[1]} x2={pose.handR[0] + 12} y2={pose.handR[1]} stroke="#059669" strokeWidth="4" strokeLinecap="round" />
            <rect x="106" y="118" width="28" height="8" rx="2" fill="currentColor" className="text-slate-400 dark:text-slate-600" />
          </g>
        );
      case 'leg_press_machine':
        return (
          <g>
            <line x1="56" y1="90" x2="82" y2="132" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-slate-400 dark:text-slate-600" />
            <line x1="82" y1="138" x2="130" y2="138" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-slate-400 dark:text-slate-600" />
            <line x1={pose.footL[0] + 4} y1={pose.footL[1] - 24} x2={pose.footL[0] + 16} y2={pose.footL[1] + 18} stroke="#059669" strokeWidth="7" strokeLinecap="round" />
          </g>
        );
      case 'leg_curl':
      case 'leg_extension':
        return (
          <circle cx={pose.footR[0]} cy={pose.footR[1]} r="5" fill="#059669" />
        );
      case 'calf_raise':
        return (
          <rect x="100" y="154" width="40" height="8" rx="2" fill="#059669" />
        );
      default:
        return null;
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 truncate">
            {pose.phaseLabel}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? `Pause ${exerciseName} animation` : `Play ${exerciseName} animation`}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 0.5 : s === 0.5 ? 1.5 : 1))}
            className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            {speed}x
          </button>
          <button
            type="button"
            onClick={() => setProgress(0)}
            aria-label="Reset animation"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <svg
        viewBox="0 0 240 180"
        className={`w-full ${compact ? 'h-40' : 'h-52'} text-slate-800 dark:text-slate-100`}
        role="img"
        aria-label={`${exerciseName} biomechanical stickman demonstration`}
      >
        <line x1="20" y1="162" x2="220" y2="162" stroke="currentColor" strokeOpacity="0.15" strokeWidth="2" />
        <line x1="120" y1="14" x2="120" y2="162" stroke="currentColor" strokeOpacity="0.06" strokeDasharray="4 4" strokeWidth="1" />

        {renderEquipment()}

        <g stroke="currentColor" strokeOpacity="0.45" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polyline points={`${pose.shoulder[0]},${pose.shoulder[1]} ${pose.elbowL[0]},${pose.elbowL[1]} ${pose.handL[0]},${pose.handL[1]}`} />
          <polyline points={`${pose.hip[0]},${pose.hip[1]} ${pose.kneeL[0]},${pose.kneeL[1]} ${pose.footL[0]},${pose.footL[1]}`} />
        </g>

        <line
          x1={pose.shoulder[0]}
          y1={pose.shoulder[1]}
          x2={pose.hip[0]}
          y2={pose.hip[1]}
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />

        <g stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polyline points={`${pose.shoulder[0]},${pose.shoulder[1]} ${pose.elbowR[0]},${pose.elbowR[1]} ${pose.handR[0]},${pose.handR[1]}`} />
          <polyline points={`${pose.hip[0]},${pose.hip[1]} ${pose.kneeR[0]},${pose.kneeR[1]} ${pose.footR[0]},${pose.footR[1]}`} />
        </g>

        <line x1={pose.head[0]} y1={pose.head[1] + 9} x2={pose.shoulder[0]} y2={pose.shoulder[1]} stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx={pose.head[0]} cy={pose.head[1]} r="10.5" fill="currentColor" />

        {[pose.shoulder, pose.hip, pose.kneeR, pose.elbowR].map(([x, y], idx) => (
          <circle key={idx} cx={x} cy={y} r="3.2" fill="#10B981" />
        ))}
      </svg>
    </div>
  );
};
