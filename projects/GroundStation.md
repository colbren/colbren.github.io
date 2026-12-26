---
layout: project
type: project
order: 2
title: Satellite ground station scheduler
short: Ground station scheduler
date: 2026-07-01
when: May – Jul 2026
bg: "#06283b"
fg: "#ffffff"
labels: [React, TypeScript, Django REST Framework, SQLite, Docker]
summary: Track passes, book ground stations, watch live telemetry and send commands from one screen.
---

A satellite in low orbit is over any one place for only a few minutes at a time. Miss that window and you wait for the next one. Operators need to know when each pass happens, which antenna and radio will cover it, and what the spacecraft is saying while it's overhead.

## What it does

- **Predicts passes** from orbit data for each satellite and ground station
- **Schedules** ground stations and radios against those passes
- **Streams telemetry** down and sends commands up during a pass

The backend is Django REST Framework over SQLite. The interface is React and TypeScript.

## The demo on the home page

The sky plot and schedule on the [home page](/#satellites) are a small stand-in I wrote for this site, not the app itself. It flies simulated circular orbits over a rotating Earth, finds the passes above Honolulu, and settles conflicts with weighted interval scheduling: when two passes overlap, the combination worth the most contact time wins.
