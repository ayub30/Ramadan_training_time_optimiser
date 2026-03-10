# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

TrainingTimeOptimiser is a machine learning project aimed at predicting or optimising training time. The repository has three top-level directories representing distinct components:

- `frontend/` — UI layer (stack TBD)
- `GradientTrees/` — Gradient-boosted tree model implementation/experiments
- `LinearRegression/` — Linear regression model implementation/experiments

The project is in early setup — all directories are currently empty.

## Architecture

The project follows a separation between ML model implementations and a frontend interface:

- ML models live in their own directories (`GradientTrees/`, `LinearRegression/`) and are likely developed as standalone scripts or notebooks before being exposed via an API or integrated into the frontend.
- `frontend/` will consume model outputs or predictions.

## Development Notes

- As code is added, update this file with build/run/test commands for each component.
- If model directories use Python, document the virtual environment setup and any `requirements.txt` or `pyproject.toml` conventions used.
- If the frontend uses a JS framework, document the package manager (npm/yarn/bun) and dev server command.
