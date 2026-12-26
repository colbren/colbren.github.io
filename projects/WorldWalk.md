---
layout: project
type: project
order: 1
title: WorldWalk
date: 2026-12-10
when: Nov – Dec 2026
role: Wrote the first working version, team of five
bg: "#a5dcd8"
labels: [PyTorch, DINOv2, CLIP, FastAPI, WebGL]
summary: Turn in place and travel the world. Street panoramas from different cities, joined where they look alike.
hero: /assets/img/worldwalk-strip.webp
heroalt: One trip unrolled, turning from Paris through Vienna and Budapest to Istanbul
links:
  - { name: Take a trip, url: "https://worldwalk-4dp.pages.dev" }
  - { name: Source code, url: "https://github.com/afifi-yusuf/worldwalk" }
---

Street-view apps let you step between places that are next to each other. WorldWalk connects places that *look* like each other. Pick two cities, turn your head, and a chain of real street panoramas carries you from one to the other.

## Finding a seam

For any two panoramas there are 8,100 ways to line up a heading in one with a heading in the other. We describe each candidate edge with brightness, color and texture on a small grid, then add CLIP and DINOv2 embeddings so the match reflects what's in the scene and not only its colors. A fast approximate pass picks 16 candidates per pair, and a full comparison ranks those.

## Planning a trip

The best seams form a directed graph of 1,836 panoramas in 54 cities, with 97,308 edges. A route comes from dynamic programming over that graph, weighing seam quality, image quality and how far the detour takes you. Longer trips pass through more cities.

## Hiding the join

A curved cut follows the path where the two images differ least. Color matching and multi-band blending do the rest. In a VR headset, estimated depth adds stereo.

## What still goes wrong

Two scenes can match in color and layout and still have streets that don't line up. Blending can hide a join, but it can't bend one road into another. The strip at the top of this page is a real trip, seams included.

*Built for CS 280A at UC Berkeley with Yusuf Afifi, Fabien Lazes, John Heibel and Md Aeinul Islam. Images: Mapillary contributors, CC BY-SA.*
