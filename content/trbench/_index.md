---
title: "Tandem repeat genotypers for nanopore data: current state"
layout: "trbench"
description: "A living, reproducible benchmark of tandem repeat genotypers for Oxford Nanopore data"
---

Tools for genotyping tandem repeats in Oxford Nanopore (ONT) sequencing data change faster than any benchmarking paper can follow. This page shows how the current releases perform. I use the same catalog as [Aliyev et al.](https://doi.org/10.1186/s13059-026-04210-y) (on which I am a co-author): 43,009 loci sampled from TRExplorer (up to 1,000 per motif size) plus the [STRchive](https://strchive.org/loci/) disease loci. The truth is the [T2T HG002 assembly](https://github.com/marbl/hg002); the input is the GIAB ONT sample HG002 (R10, sup basecalls, about 30x). Loci are reported in two classes: STR (motif 1 to 6 bp) and VNTR (motif longer than 6 bp).
