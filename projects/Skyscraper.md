---
layout: project
type: project
order: 5
title: Skyscraper
date: 2026-12-12
when: Fall 2026
role: Team of four
bg: "#46307f"
fg: "#ffffff"
labels: [ROS2, MoveIt 2, Python, RealSense, SAM 2]
summary: A robot arm that finds scattered blocks, builds a 16-block tower, then knocks it down.
links:
  - { name: Full report, url: "https://skyscraper-robotics.github.io" }
---

<video controls muted playsinline preload="none" poster="/assets/img/skyscraper-poster.webp"><source src="/assets/video/skyscraper.mp4" type="video/mp4"></video>

One service call starts it. A UR7e arm with a depth camera on its wrist finds red and green blocks lying anywhere on the table, stacks them into eight crossed layers, then sweeps through the base.

## Why it's hard

The gripper opens to 32.5 mm around a 25 mm block, which leaves 3.75 mm on each side. Every block sits on others that were themselves placed with some error, so mistakes add up as the tower rises.

## What made it work

**A close-up before every pick.** Our biggest misses were blocks near the edge of the camera's view, where depth noise turns into sideways error. Moving the camera straight over the block cut depth noise about 3.3 times.

**A fresh look before every place.** The arm re-measures the tower from the blocks already there, then places relative to that, not to the original plan.

**Straight lines near anything breakable.** Big moves happen above the tower. The last 5 cm is always a slow vertical line.

## My add-on

Color thresholds are sensitive to lighting, and tuning them by hand is slow. I wrote a SAM 2 segmentation add-on that reduces how much of that tuning is needed.
