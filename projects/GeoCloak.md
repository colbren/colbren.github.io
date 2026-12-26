---
layout: project
type: project
order: 6
short: GeoCloak
when: Jan 2025 – 2026
role: AI research assistant, co-author
bg: "#e5007d"
fg: "#ffffff"
links:
  - { name: Paper on arXiv, url: "https://arxiv.org/abs/2611.26987" }
image: img/pixel_shap_cover.png
title: "GeoCloak"
date: 2025-05-16
published: true
labels:
  - Interpretability
  - Privacy
  - Vision-Language Models
  - Python
summary: "Finds the clues that let AI models work out where a photo was taken, then edits them out."
---

<div class="text-center p-4">
  <img width="500px" src="../img/pixel_shap_segmentation.png" class="img-thumbnail" >
  <img width="500px" src="../img/pixel_shap_importance.png" class="img-thumbnail" >
</div>

**Project overview:** GeoCloak is a privacy-preserving pipeline that measures and mitigates geolocation leakage from images. I combined DINO feature embeddings, SAM2 segmentation, and PixelSHAP attributions to quantify the importance of *fine-grained visual cues* (e.g., distinctive skylines, storefront typography, vegetation patterns, transit signage) that a vision(-language) model uses to infer location. Guided by those importance scores, GeoCloak generates counterfactual edits that selectively obscure high-risk regions—via blurring, inpainting, or texture substitution—while preserving overall scene semantics and downstream utility. The result is an *automated*, data-driven defense that substantially reduces geolocation confidence for models like OpenAI’s o3 without rendering images unusable.

**My role & responsibilities:** I architected and implemented the end-to-end system:
- Built the attribution stack (Python/PyTorch): SAM2 to segment images into coherent regions; DINO to embed regions; PixelSHAP to compute per-segment contribution scores to the geolocation prediction.
- Integrated an o3 model inference wrapper to obtain model logits/confidence for candidate locations, enabling attribution against the actual decision boundary.
- Designed a counterfactual optimizer that selects a minimal set of high-risk segments under a “privacy budget,” applies targeted transformations, and re-queries the model to verify risk reduction.
- Produced evaluation scripts, ablations (segment granularity, edit types, budget), and visual dashboards for before/after attribution maps and confidence scores.

**What I learned:** This project taught me how interpretability can drive practical privacy defenses: Pixel-level attributions make it possible to *surgically* intervene where risk is concentrated instead of applying coarse global blurs. I also learned to balance privacy–utility trade-offs by formalizing edit budgets and similarity constraints; small, well-placed counterfactuals often outperform heavy-handed redactions. Finally, working with segmentation, attribution, and model APIs in one loop reinforced the importance of reproducible pipelines, robust calibration of SHAP scores, and thorough evaluation across image types (street-level vs. landscape) to avoid dataset-specific shortcuts. GeoCloak is a step toward transparent, user-controllable protections against location inference—showing how modern vision tools can be combined to both *explain* and *mitigate* model behavior.

The paper is on [arXiv](https://arxiv.org/abs/2611.26987). Source code is not available to the public yet.
