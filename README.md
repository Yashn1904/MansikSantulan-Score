# MansikSantulan Score

A machine learning app that predicts a student’s mental health score from lifestyle and academic factors.

> **Disclaimer:** This is an educational project. It is not a medical or diagnostic tool.

**Live demo:** https://mansiksantulan-score-2.onrender.com

## Dataset

`Student Social Media And Mental Health Impact.csv`: 5,000 records and 13 columns, covering age, gender, country, academic level, social media use, study, physical activity, sleep, stress level and the target, `Mental_Health_Score`.

## Approach

- Removed duplicate rows and clipped negative physical activity hours to zero
- Grouped less frequent countries as “Other”
- Log-transformed study hours, scaled numeric features, and applied ordinal and one-hot encoding
- Split the data 70/30 into training and test sets

## Results

| Model | Training R² | Test R² | MAE | RMSE |
| --- | --- | --- | --- | --- |
| Linear Regression | 0.72 | 0.74 | 0.54 | 0.68 |
| Random Forest (default) | 0.98 | 0.88 | 0.35 | 0.46 |
| Random Forest (tuned) | 0.95 | 0.87 | 0.37 | 0.49 |

The default Random Forest is the saved model. The gap between its training and test scores suggests some overfitting.

## Tech stack

Python, Pandas, NumPy, Scikit-learn, FastAPI, Render, HTML, CSS, JavaScript

## Run the API locally

Use Python 3.11.

```bash
git clone https://github.com/Yashn1904/MansikSantulan-Score.git
cd MansikSantulan-Score
pip install -r requirements.txt
uvicorn main:app --reload
```

Open http://127.0.0.1:8000/docs to try the `/predict` endpoint.

The web page (`index.html`) calls the hosted API. To use your local one, change `API_BASE` in `script.js` to `http://127.0.0.1:8000`.
