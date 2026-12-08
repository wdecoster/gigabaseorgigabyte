---
title: "Tandem repeat genotypers: what changed since the benchmark paper"
date: 2026-12-08T10:15:00+01:00
draft: false
underlinelinks: true
tags: ["tandem repeats", "benchmarking", "long reads"]
categories: ["Bioinformatics"]
---

The benchmark of [Aliyev et al. (Genome Biology, 2026)](https://doi.org/10.1186/s13059-026-04210-y) compared seven tandem repeat genotypers on nanopore data. Its versions are already history for some of the tools. While building a [rerunnable version of that benchmark](../2026-12-08-living-tandem-repeat-benchmark/) I ran the paper's versions and the current releases through the same pipeline on the same data, so the differences can be read off directly. This post is that comparison.

{{< admonition type="note" title="Conflict of interest" >}}
I develop STRdust and inquiSTR. Both are run under the same rules as the other tools. The STRdust numbers below are a large improvement, and I used the benchmark to iterate and improve the tool.
{{< /admonition >}}

Everything here is HG002 (ONT R10, sup basecalls, about 30x from one flow cell, realigned and re-phased; all versions ran on this one input) against the [T2T HG002 assembly](https://github.com/marbl/hg002), on the paper's catalog of 43,009 loci (so not genome-wide). "Exact" is the share of truth loci where every allele has exactly the assembly length, and loci without a call count as wrong. Times are the median of three repetitions, one thread, chr20, on one laptop (four sessions with the same protocol, each with LongTR 1.2 as a check: 45 to 51 s; the three repetitions agreed within 13%): they say how versions compare, not how long a genome takes, and they are not the paper's times.

## The table

| Tool | Paper version | Now | Exact, all loci | Exact, STR (1 to 6 bp) | Chr20 time |
|---|---|---|---|---|---|
| ATaRVa | 0.5.0 | 0.10.0 | 96.5% to 97.1% | 85.4% to 86.8% | 237 s to 101 s |
| LongTR | 1.2 | 1.2 | unchanged | unchanged | 45 s |
| medaka tandem | 2.1.1 | 2.2.2 | 97.0%, identical | 88.0%, identical | 283 s to 60 s |
| STRdust | 0.16.0 | 1.6.0 | 70.9% to 97.1% | 61.0% to 87.6% | 507 s to 23 s |
| STRkit | 0.24.2 | 0.25.0 | 67.0% to 90.7% | 80.0% to 82.8% | 62 s to 90 s |
| vamos | 3.0.5 | 3.1.1 | 94.9% to 96.3% | 84.6% to 88.0% | 27 s to 25 s |
| Straglr | 1.5.5 | not rerun (legacy) | not on this input | not on this input | not rerun |

## Tools added since the paper

Two tools that were not in the paper are now run with the same pipeline and appear on the dashboard:

| Tool | Version | Output | Exact, all loci | Exact, STR | Exact, VNTR | Chr20 time |
|---|---|---|---|---|---|---|
| mahi-mahi | 1.0.0 | lengths only | 96.7% | 82.3% (83.5% of STR loci called; 98.6% without homopolymers) | 99.1% | 24 min |
| inquiSTR | 0.33.0 (phased) | lengths only | 97.1% | 90.3% | 98.2% | 23 s |

mahi-mahi and inquiSTR report allele lengths only, not sequences, so they cannot take part in a sequence-level comparison. inquiSTR is mine, see the note above; it is shown in its phased mode, the better one on this input. Its 0.30.0 release had a default discussed below; the numbers here are for 0.33.0. abacus is not in the table: its developers have a fix for the repeat edges planned for version 3.1.0, and it joins once that is released. TREAT, a newer tool from the Holstege lab, is also on my radar and is being tested.

## How STRdust improved

From the paper's 0.16.0 to the current 1.6.0, exact lengths over all loci went from 70.9% to 97.1%. The gain is in both classes (STR 61.0% to 87.6%, long motifs 72.6% to 98.7%), while the call rate went slightly down (99.5% to 98.9%), so the gain does not come from calling more loci. Part of the gain is the mode: on this haplotagged input STRdust is run in its default, phased mode, which the paper's input did not allow, and the unphased mode of the same code gives 92.7%. At the sequence level 1.6.0 gets 96.6% of truth loci exactly right, against 91.9% for 1.5.0; the gap was a single-base difference inside an allele of almost reference length that 1.5.0 did not report. Runtime went from 507 s to 23 s on chr20.  We have only run these versions so far; the releases in between would show where the improvement came from, and are something for a later blog post.

## What stands out

- **STRdust and STRkit changed the most.** Over all loci STRdust gained the most (70.9% to 97.1%, +26.2 points) and STRkit slightly less (67.0% to 90.7%, +23.7 points); in the STR class and in run time STRdust moved most (61.0% to 87.6% exact, 8.5 minutes to 23 seconds on chr20). The paper's version also gave different calls from run to run (76% of VCF records identical between three repetitions on chr20, against 100% for 1.6.0). One caveat on which version the paper used: its Methods text and its Table 1 and code disagree on the STRdust version; I ran the 0.16.0 of the table.
- **ATaRVa gained a little and became much faster; medaka only became faster.** ATaRVa gained 0.6 points over all loci (STR class: 85.4% to 86.8%) and runs 57% faster; medaka's output is identical between the two versions on chr20 and on this sample, and it runs almost five times as fast. (The paper's medaka 2.1.1 only runs in a patched container, with a newer dependency than the release pinned; the identity is with that patched build.) Getting an old version to run again at all is a small example of why pinned containers matter for a benchmark that is meant to be rerun. At the sequence level ATaRVa did improve: the share of truth loci with exactly the assembly sequence went from 88.4% (0.5.0) to 96.9% (0.10.0).
- **STRkit: mostly a change in how many loci are called.** The paper's 0.24.2 called only 70% of the catalog (65% of the long-motif loci), so only 67% of truth loci were exactly right, although 96.6% of the alleles it did call were exact. Version 0.25.0 calls 94% of loci and gets 90.7% of truth loci exactly right, at the price of a slower run (62 s to 90 s on chr20).
- **vamos improved moderately**: 94.9% to 96.3% over all loci, 84.6% to 88.0% for the STR class, and the call rate rose from 97.5% to 99.5%, with the same run time.
- **LongTR has not changed** (1.2 in both).
- **Straglr is no longer run.** Its runs were slow enough to hold up every rerun on the shared server, so it is on legacy status: it was run once on an earlier input and is not part of the current-state view.

## How much this says

One sample, one catalog of loci, one input file, one run per version (three for timing). The input is itself a choice: my first, two-flow-cell input gave vamos and medaka 0.7 points less over all loci and made inquiSTR's unphased mode look better than its phased one. A version change can be a change of defaults as much as of the algorithm: inquiSTR 0.30.0 made a default more permissive and lost accuracy until its `--minlen` was set back (0.31.0, a day later, recovers it; measured on the earlier input), which is the kind of change that only shows up when versions are rerun side by side. If you develop one of these tools and see something wrong in how it is run here, [please tell me](https://github.com/wdecoster/TR-Benchmarking/blob/main/docs/DEVELOPERS.md).
