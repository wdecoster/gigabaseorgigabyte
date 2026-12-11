---
title: "Timing tandem repeat genotypers: laptop or server, and who can use more cores?"
date: 2026-12-10T12:00:00+01:00
draft: false
underlinelinks: true
tags: ["tandem repeats", "benchmarking", "long reads"]
categories: ["Bioinformatics"]
---

The [living tandem repeat software benchmark](../2026-12-08-living-tandem-repeat-benchmark/) reports a run time for every tool. I would prefer to run those timings on our HPC cluster, but often my colleagues are hammering the machine too, making for an uneven spread of load and unpredictable performance. Therefore, the solution became to use my own laptop, and measure the timings when I am not using it, at night, on a small repeat catalog (the chr20 repeats from the benchmark), one tool at a time, using just one core, in triplicate. LongTR is ran every time, to compare against and check for consistency. Of course, all of this begs the question if the those timings also hold on a larger input and a different machine. This week I noticed a relatively quiet moment on one of our servers, so I ran a bigger test (the chr1 repeats from the benchmark, about four times more loci) to compare laptop vs. server.

The results below come from recent versions of eight tools, again ran in triplicate. This small experiment shows that the relative performance of the tools is largely consistent between a small input on a laptop and a larger input on a shared server, and the difference in absolute times scales roughly with the number of loci to genotype, although there are exceptions like mahi-mahi which was faster on the larger catalog on the server than a smaller catalog on the laptop. Of course, all of these tools were still ran with just one core, and the results may differ when using multiple cores.

![Run times of eight tandem repeat genotypers on a laptop (chr20) and a shared server (chr1), three replicates per tool, log axes. The dashed line marks a 3.5-fold increase, the ratio of the number of repeat loci on chr1 (3,488) to chr20 (992).](/gigabaseorgigabyte/images/2026-12_timing_laptop_vs_server.png)
