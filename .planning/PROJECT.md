# Project: Ramadan Workout Recommendation System

## Vision
A mobile app that recommends the best workout time during Ramadan by running two ML models (Logistic Regression + XGBoost) and displaying predictions side by side.

## Tech Stack
- **ML**: Python, pandas, scikit-learn, XGBoost
- **API**: FastAPI + uvicorn
- **Mobile**: React Native + Expo
- **Deployment**: Local first, then Railway or Render

## Key Decisions
- Two models compared side by side (not ensembled)
- Normalisation for LR only, raw features for XGBoost
- Single constants.py as source of truth for feature lists
- TDD methodology throughout
- Immutable data patterns (no DataFrame mutation)
