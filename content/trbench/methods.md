---
title: "Methods and definitions"
layout: "single"
description: "How the tandem repeat benchmark is run and what each number means"
---

[Back to the current state](../)

## What is run
- **Scope:** Oxford Nanopore reads only (R10 for the benchmark sample, R9 for the pathogenic panel). Tools that need another platform, such as TRGT for PacBio HiFi reads, are not included, so no statement is made about them or about how ONT tools compare with them.
- **Pipeline:** the public [TR-Benchmarking](https://github.com/wdecoster/TR-Benchmarking) fork of the benchmark paper's workflow (Nextflow, with a pinned container version for every tool). The commit of each report is shown on the page.
- **Versions:** the page shows the current release of each tool by default. Major and minor releases are rerun; a patch release only when its developer says it changes results. Earlier versions, including the ones of the benchmark paper (marked *paper*), stay available with the settings they were run with; we reran the paper's versions to check that our pipeline gives sensible results, not as the subject of this page.
- **Straglr:** Straglr 1.5.5, the version of the benchmark paper, was run once on HG002 and is not rerun because it is too slow for a pipeline that reruns on every release: 1 day and 21 hours with a peak of 117 GB of memory for that sample, and on a 7 Gb sample of the pathogenic panel it had not finished after 3.5 hours. It was run on an earlier input only, so it is not shown with the current results. If you develop Straglr and have a faster configuration, I would like to hear about it and it can return.
- **STRdust 1.6.0:** the release, run with its default settings, which on the haplotagged HG002 input means phased. Its new defaults were tested beforehand as the flags `--ref-max-edits 0 --no-allele-merge` on a development build; the dashboard runs use no flags. The pathogenic panel has no phase tags and is run unphased (`--unphased ward`). The paper's 0.16.0 is shown as it was run, unphased with the paper's settings.
- **abacus:** not in the results for now. Version 3.0.0 needed two loci removed to finish (adaptation A-abacus-2) and its developers recommended a rotated catalog and are fixing the repeat edges in 3.1.0; it is added when that is released.
- **Adaptations:** everything I changed to get a tool to run is registered, with the reason, in [ADAPTATIONS.md](https://github.com/wdecoster/TR-Benchmarking/blob/main/docs/ADAPTATIONS.md).
- **Developers:** the exact command of every tool is in [COMMANDS.md](https://github.com/wdecoster/TR-Benchmarking/blob/main/docs/COMMANDS.md). You are invited to say how your tool should be run: see the banner and [DEVELOPERS.md](https://github.com/wdecoster/TR-Benchmarking/blob/main/docs/DEVELOPERS.md). Accepted changes are rerun and published next to the earlier result.
- **Conflict of interest:** I develop STRdust and inquiSTR, and I am a co-author of the benchmark paper this builds on ([Aliyev et al., Genome Biology 2026](https://doi.org/10.1186/s13059-026-04210-y)). My tools are run under the same rules as the others and their settings change only through public issues. 

## Data and truth
- One sample, HG002 (public GIAB sample): ONT R10, sup basecalls, about 30x from a single flow cell, aligned to GRCh38 without alt contigs, realigned with minimap2 (`-x lr:hq`) and re-phased (DeepVariant and LongPhase). Every row of the accuracy table uses this one input. (I started with a two-flow-cell CRAM whose phasing tags turned out to be inconsistent; its results are not shown. Compared with them, vamos and medaka gain 0.7 points over all loci on this input, and inquiSTR's phased mode, not its unphased one, is the better.)
- Truth: the [T2T HG002 v1.1 assembly](https://github.com/marbl/hg002), aligned with minimap2 `-x asm5`. The allele length of a haplotype at a locus is taken from the assembly contigs that span it, by the method of the paper's own script. A haplotype has a truth length only if all its spanning contigs agree.
- Loci: the paper's catalog (43,009 loci): a sample of loci from TRExplorer, about 1,000 per motif length, plus the STRchive disease loci. Loci are split by motif length into STR (1 to 6 bp) and VNTR (longer). The analysis "without homopolymers" leaves out all loci with a 1 bp motif, for every tool.

## Modes
- **Default:** each tool with the settings of the benchmark paper's workflow (see the commands page). STRdust 1.x is run with its defaults (phased on haplotagged input); inquiSTR is run phased, as the input is haplotagged, and the unphased results are kept in the repository but not shown.
- **Sensitive:** the minimum read support is lowered to one read (the closest equivalent each tool offers). It is only used for the pathogenic panel, where depth at the disease loci is low; it is not used for HG002 at about 30x.

## Two different data sets
The HG002 results (R10 reads, T2T assembly as truth, a catalog of 43,009 loci) and the pathogenic panel (R9 adaptive-sampling reads, lab-measured allele sizes as truth, disease loci only) differ in chemistry, depth, loci and truth. Their numbers cannot be compared with each other, and a tool can rank differently on the two.

## Metrics
- **Call rate:** the share of catalog loci with a genotype. A locus a tool cannot take counts as not called.
- **Exact length, all truth loci:** of the loci with an assembly genotype, the share where every called allele has exactly the assembly length. A locus without a call counts as wrong, so a tool cannot gain by skipping hard loci.
- **Alleles exact length / within 1 bp / off by more than one motif:** shares of the called alleles at called loci, by the length difference to the assembly allele: 0 bp (exact), at most 1 bp, or more than the motif length of the locus (so 2 bp or more for a mononucleotide repeat, more than 50 bp for a 50 bp motif). Called alleles are paired with the assembly alleles so the total difference is smallest.
- **Lengths and sequences.** The main numbers compare allele lengths. For tools that write allele sequences there are two more columns: the share of truth loci where every called allele has exactly the assembly sequence (a locus without a call, or without a usable sequence, counts as wrong), and the mean edit distance in bp between called and assembly alleles (diploid alleles are paired so that the total distance is smallest). Tools that write only lengths (inquiSTR, mahi-mahi, Straglr) have no sequence values; these are shown as missing and never as zero.
- **Timing:** wall time of one thread on chr20 of HG002 (the genotyping step only, on an already aligned CRAM; alignment is not included), three repetitions per tool version on one laptop (Intel Core i7-1265U, AC power, performance profile, Docker VM pinned to the performance cores). It shows relative cost between tools, not genome-wide runtime. One thread is the common denominator: LongTR has no multithreading (its documentation suggests splitting the work by chromosome or catalog), whereas the other tools can use several threads; how much they gain is not measured here. The versions were timed in four sessions with the same protocol (the current versions and inquiSTR, the paper versions, STRdust 1.6.0 from its bioconda container, and ATaRVa 0.10.0); LongTR 1.2 is timed as an anchor in every session and ran 45 to 51 s. Times are not scaled between sessions. The first session covers the current versions, including mahi-mahi.
- **Rerun determinism:** whether three repetitions give the same VCF records and allele lengths (next section).

## Do reruns give the same calls?
I ran every tool three times on the same input (chr20 of HG002, same settings). {{< trbench-determinism >}}

## Checking the pipeline against the benchmark paper
This was done for one part of the paper only, the pathogenic loci, because it is the only analysis whose per-sample results are published in a form that can be compared directly. To check that this pipeline gives sensible results, I reran that analysis: 27 public adaptive-sampling samples (Stevanovski et al. 2022, SRA PRJNA786382) aligned with minimap2, genotyped at the disease loci with the paper's tool versions, and extracted with the paper's own script (with one change: records that start in the flanking sequence are kept, which the paper's filter drops for LongTR and STRkit). Our calls have the same two allele lengths as the published calls at 41% (ATaRVa, 11 of 27) to 88% of the loci per tool in default mode, and are never identical at every locus. Against the molecular allele sizes of the samples (Southern blot and RP-PCR) the number of correctly sized alleles was within 0 to 2 of the published tables for every tool (for example 28 of 41 alleles within 10% of the molecular size for STRdust, in both; loci that we did not call count as wrong). vamos 3.0.5 has a record at only 12 of the 27 loci in the panel, vamos 3.1.1 at all 27. LongTR 1.2 in default mode wrote no record at any locus of the panel (cause not examined); in sensitive mode, with lower read and quality thresholds, it genotypes all 27 samples. The alignments were made by me, so I read this as agreement in outcome, not as an identical reproduction. The accuracy results on HG002 were not compared with the paper's: its truth is the HPRC assemblies on other samples, and its Mendelian consistency analysis was not repeated (see below).

## Analyses of the paper that were not performed
The Mendelian consistency analysis (HG002 trio) and the HPRC-based accuracy analysis of the benchmark paper were not performed here.

## What this page is not
It is not a ranking of tools for your question. One sample, one platform and chemistry, and one catalog of loci favour some tools over others, and the numbers carry the settings they were run with.
