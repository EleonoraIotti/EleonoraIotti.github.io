---
title: other recent research
anchor: side_projects
zone: left
order: 35
more: true
hidden: false
---
{% comment %}
I'm investigating emerging phenomena in neural networks, in particular when logic and causal behaviors appear. The idea stemmed from the recent growing interest in explainable AI.
Part of these emerging behaviors should have something to do with Horn-clauses, Hasse diagrams, and Huffman codes. However, this is yet a work-in-progress.
{% endcomment %}

The work on pallet stability went on after the end of the PON programme. We moved the simulation of the shrink wrap to Blender, to generate synthetic data and analyse failures; then, since bidirectional forces on the film turned out to be hard to handle there, we built a new engine from scratch where those forces are modelled as soft constraints:

{% include publications.html keys="iciap2025 stag2025" %}

Together with A. Russo and A. Dal Palù, I also explored how Answer Set Programming can explain the predictions of a malware detector, in terms of the features that drive them:

{% include publications.html keys="cilc2025" %}

Several interns and thesis students are currently working on this project, testing how effective a wide range of AI models are at the static analysis of malware.
