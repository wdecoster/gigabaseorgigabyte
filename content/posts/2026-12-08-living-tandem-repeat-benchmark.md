---
title: "A living benchmark for tandem repeat genotypers on nanopore data"
date: 2026-12-08T10:00:00+01:00
draft: false
underlinelinks: true
tags: ["tandem repeats", "benchmarking", "long reads", "reproducibility"]
categories: ["Bioinformatics"]
---

Tools for genotyping tandem repeats from nanopore data get new versions faster than a paper can be written about them. The benchmark of [Aliyev et al. (Genome Biology, 2026)](https://doi.org/10.1186/s13059-026-04210-y) compared seven of them on a carefully built catalog. I took that workflow, made adaptations to it and made it rerunnable in a [public fork](https://github.com/wdecoster/TR-Benchmarking), and now rerun it when a tool releases a new major or minor version. The result is a [dashboard](../../trbench/) of the current state of the field rather than a snapshot in a paper. How current versions differ from the versions used in the paper is described in [a separate post](../2026-12-08-tr-genotypers-since-the-paper/).

{{< admonition type="note" title="Disclaimer" >}}
I develop STRdust and inquiSTR, two of the tools on the dashboard. They are run under the same rules as the others. I am also a co-author of the paper this work builds on ([Aliyev et al., Genome Biology 2026](https://doi.org/10.1186/s13059-026-04210-y)).
{{< /admonition >}}

## Developers: tell me how to run your tool better

If you develop one of these tools, this benchmark is only fair if I run your tool the way you would. The command line, the catalog conversion, the container, the version, how I read your output: any of it. Open an issue (there is a template for exactly this) and what happens next is written down: the discussion is public, accepted changes are rerun and shown next to the earlier result, and nothing changes silently.

## Setup

This is a benchmark for Oxford Nanopore data only: tools for other platforms, such as TRGT for PacBio HiFi reads, are not included. Benchmarking is done on one sample (HG002, ONT R10 with sup basecalls, about 30x from a single flow cell, realigned with minimap2 and re-phased), with the [HG002 T2T](https://github.com/marbl/hg002) assembly as truth, and the paper's catalog of 43,009 loci. This benchmark catalog is a sample of loci across the genome, not genome-wide. Loci are reported separately for short motifs (STRs, 1 to 6 bp) and long motifs (VNTRs). The metric I trust most is the share of truth loci where every allele has exactly the assembly length, counting loci without a call as wrong, so that skipping hard loci cannot help a tool. Everything done to get a tool to run is listed with its reason in a register of adaptations, and the commands are the ones in the workflow.

## Where the tools stand now

- **Over all loci, most current releases are close.** ATaRVa 0.10.0, LongTR 1.2, mahi-mahi 1.0.0, medaka 2.2.2, vamos 3.1.1 and inquiSTR 0.33.0 get 96.3 to 97.1% of truth loci exactly right, and so does STRdust 1.6.0 (97.1%). STRkit 0.25.0 is at 90.7%.
- **The STR class is where they differ.** For motifs of 1 to 6 bp the same tools range from 82% (mahi-mahi) to 90% (inquiSTR), with medaka and vamos at 88% and STRdust at 87.6%, against 98 to 99% for the long-motif loci (vamos 97.6%). mahi-mahi's low value is mostly loci it does not call: it genotypes 83.5% of the STR loci, and without the homopolymers its exact-length share is 98.6%, the highest of all tools in that view (inquiSTR 98.3%). Because long motifs are most of the catalog, the overall number hides this.
- **Defaults matter.** inquiSTR 0.30.0 made its minimum indel length inclusive but kept the default at 1, so single-base indels were counted and the exact-length share dropped (on the input I used at the time, unphased 96.2% to 92.7%). Rerunning with `--minlen 2` restored the earlier result exactly, and the next release, 0.31.0, came a day later and gets 96.2% again with its defaults. A rerunnable benchmark finds this kind of thing, and its correction, within days of a release.
- **The input matters too, and for one tool it changes the ranking of its own modes.** I first ran everything on a two-flow-cell CRAM whose phasing tags were inconsistent; there inquiSTR's unphased mode looked better than the phased one. On the single-flow-cell input shown here the phased mode is better (97.1% against 96.1%), and vamos and medaka gained 0.7 points over all loci (1.3 points for the STR class) compared with that first input. All numbers on the dashboard come from the single-flow-cell input.
- **Sequence-level accuracy is lower for some tools than their length-level numbers suggest.** Among the tools that write allele sequences, the share of truth loci with exactly the assembly sequence is 96.9% for ATaRVa 0.10.0, 96.8% for medaka 2.2.2, 96.6% for STRdust 1.6.0, 95.9% for LongTR 1.2, 91.3% for vamos 3.1.1 and 86.2% for STRkit 0.25.0, so the sequence level costs vamos and STRkit about 5 percentage points relative to their length-level numbers. STRdust had the same gap until 1.6.0 (91.9% for 1.5.0 in its phased mode): it did not report a single-base difference inside an allele of almost reference length, which the other tools do, and 1.6.0 does. inquiSTR and mahi-mahi report lengths only.
- **Speed differs by orders of magnitude.** On chr20 with one thread, inquiSTR, vamos and STRdust take about 25 seconds (inquiSTR 23, STRdust 23, vamos 25), LongTR about 45 seconds, and mahi-mahi more than 20 minutes; three repetitions agree within 13%. These are relative costs, not genome-wide runtimes.
- **Most tools give the same calls when rerun.** On chr20, three repetitions gave identical VCF records for ATaRVa, inquiSTR, mahi-mahi, medaka, STRdust 1.6.0 and vamos. STRkit and LongTR differed at a few loci.
- **abacus and TREAT are not included yet.** abacus: its developers replied to my issues with a catalog layout that suits version 3.0.0 better and a fix for the repeat edges planned for 3.1.0, so it joins the results once that release is out rather than with a number that is about to be superseded. [TREAT](https://github.com/holstegelab/TREAT) from the Holstege lab, which genotypes repeats through a local assembly of the reads, is on my radar as well: a first test on one chromosome ran, but it needs a BAM instead of a CRAM, writes its allele sequences to a separate FASTA file, and its VCF cannot be read by standard tools. I have opened issues with the developers ([#7](https://github.com/holstegelab/TREAT/issues/7), [#8](https://github.com/holstegelab/TREAT/issues/8), [#9](https://github.com/holstegelab/TREAT/issues/9)), and it joins once these are sorted out.
