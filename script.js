(() => {
    "use strict";

    // FastAPI backend URL
    const API_BASE = "https://mansiksantulan-score-1.onrender.com";

    // HTML elements
    const form = document.getElementById("predict-form");
    const submitBtn = document.getElementById("submit-btn");
    const resetBtn = document.getElementById("reset-btn");
    const errorRetryBtn = document.getElementById("error-retry-btn");

    const stateIdle = document.getElementById("state-idle");
    const stateLoading = document.getElementById("state-loading");
    const stateResult = document.getElementById("state-result");
    const stateError = document.getElementById("state-error");

    const scoreNumberEl = document.getElementById("score-number");
    const scoreBandEl = document.getElementById("score-band");
    const scoreContextEl = document.getElementById("score-context");

    const gaugeFill = document.getElementById("gauge-fill");
    const errorCopyEl = document.getElementById("error-copy");

    const stressHiddenInput = document.getElementById("stress_level");
    const segGroup = document.getElementById("stress_level_group");

    const GAUGE_ARC_LENGTH = 314;


    // -------------------------------------------------
    // Draw gauge tick marks
    // -------------------------------------------------

    function drawTicks() {

        document.querySelectorAll(".gauge-ticks").forEach((g) => {

            g.innerHTML = "";

            const cx = 120;
            const cy = 140;
            const rOuter = 100;
            const rInner = 90;

            for (let i = 0; i <= 10; i += 2) {

                const angle = Math.PI - (i / 10) * Math.PI;

                const x1 = cx + rOuter * Math.cos(angle);
                const y1 = cy - rOuter * Math.sin(angle);

                const x2 = cx + rInner * Math.cos(angle);
                const y2 = cy - rInner * Math.sin(angle);

                const line = document.createElementNS(
                    "http://www.w3.org/2000/svg",
                    "line"
                );

                line.setAttribute("x1", x1.toFixed(1));
                line.setAttribute("y1", y1.toFixed(1));
                line.setAttribute("x2", x2.toFixed(1));
                line.setAttribute("y2", y2.toFixed(1));

                g.appendChild(line);
            }
        });
    }

    drawTicks();


    // -------------------------------------------------
    // Stress level selection
    // -------------------------------------------------

    segGroup.querySelectorAll(".seg-btn").forEach((btn) => {

        btn.addEventListener("click", () => {

            segGroup.querySelectorAll(".seg-btn").forEach((b) => {
                b.classList.remove("active");
            });

            btn.classList.add("active");

            stressHiddenInput.value = btn.dataset.value;

            clearFieldError(stressHiddenInput);
        });
    });


    // -------------------------------------------------
    // Error handling functions
    // -------------------------------------------------

    function fieldWrapper(input) {
        return input.closest(".field");
    }

    function setFieldError(input, message) {

        const wrap = fieldWrapper(input);

        if (!wrap) return;

        wrap.classList.add("field-error");

        const msgEl = wrap.querySelector(".error-msg");

        if (msgEl) {
            msgEl.textContent = message;
        }
    }

    function clearFieldError(input) {

        const wrap = fieldWrapper(input);

        if (!wrap) return;

        wrap.classList.remove("field-error");

        const msgEl = wrap.querySelector(".error-msg");

        if (msgEl) {
            msgEl.textContent = "";
        }
    }

    function clearAllErrors() {

        form.querySelectorAll(".field").forEach((field) => {
            field.classList.remove("field-error");
        });

        form.querySelectorAll(".error-msg").forEach((msg) => {
            msg.textContent = "";
        });
    }


    // -------------------------------------------------
    // Collect form data
    // -------------------------------------------------

    function collectPayload() {

        const fd = new FormData(form);

        return {

            age: fd.get("age") === ""
                ? NaN
                : Number(fd.get("age")),

            gender: fd.get("gender") || "",

            country: (fd.get("country") || "").trim(),

            academic_level: fd.get("academic_level") || "",

            most_used_platform: fd.get("most_used_platform") || "",

            purpose_of_use: fd.get("purpose_of_use") || "",

            avg_daily_usage_hours: fd.get("avg_daily_usage_hours") === ""
                ? NaN
                : Number(fd.get("avg_daily_usage_hours")),

            daily_unlocks: fd.get("daily_unlocks") === ""
                ? NaN
                : Number(fd.get("daily_unlocks")),

            study_hours: fd.get("study_hours") === ""
                ? NaN
                : Number(fd.get("study_hours")),

            physical_activity_hours: fd.get("physical_activity_hours") === ""
                ? NaN
                : Number(fd.get("physical_activity_hours")),

            sleep_hours_per_night: fd.get("sleep_hours_per_night") === ""
                ? NaN
                : Number(fd.get("sleep_hours_per_night")),

            stress_level: fd.get("stress_level") || ""
        };
    }


    // -------------------------------------------------
    // Validate inputs
    // -------------------------------------------------

    function validate(payload) {

        const errors = [];

        const numericChecks = [

            ["age", 10, 100],

            ["avg_daily_usage_hours", 0, 24],

            ["daily_unlocks", 0, Infinity],

            ["study_hours", 0, 24],

            ["physical_activity_hours", 0, 24],

            ["sleep_hours_per_night", 0, 24]

        ];

        numericChecks.forEach(([key, min, max]) => {

            const input = document.getElementById(key);
            const val = payload[key];

            if (!Number.isFinite(val)) {

                errors.push([input, "Please enter a valid number."]);

            } else if (val < min || val > max) {

                errors.push([
                    input,
                    `Value must be between ${min} and ${max === Infinity ? "0+" : max}.`
                ]);
            }
        });


        const requiredFields = [

            "gender",
            "country",
            "academic_level",
            "most_used_platform",
            "purpose_of_use"

        ];

        requiredFields.forEach((key) => {

            const input = document.getElementById(key);

            if (!payload[key]) {
                errors.push([input, "This field is required."]);
            }
        });


        if (!payload.stress_level) {

            errors.push([
                stressHiddenInput,
                "Please select a stress level."
            ]);
        }

        return errors;
    }


    // -------------------------------------------------
    // Change result panel state
    // -------------------------------------------------

    function showState(name) {

        [
            stateIdle,
            stateLoading,
            stateResult,
            stateError

        ].forEach((el) => {

            el.hidden = true;

        });

        const states = {

            idle: stateIdle,
            loading: stateLoading,
            result: stateResult,
            error: stateError

        };

        states[name].hidden = false;
    }


    // -------------------------------------------------
    // Submit button loading state
    // -------------------------------------------------

    function setSubmitting(isSubmitting) {

        submitBtn.disabled = isSubmitting;

        submitBtn.classList.toggle("loading", isSubmitting);
    }


    // -------------------------------------------------
    // Display prediction result
    // -------------------------------------------------

    function renderResult(score) {

        if (!Number.isFinite(score)) {

            renderError(
                "Invalid prediction",
                "The server returned an invalid score."
            );

            return;
        }

        scoreNumberEl.textContent = score.toFixed(2);

        scoreBandEl.textContent = "Prediction Generated";

        scoreContextEl.textContent =
            "This is the score predicted by your machine learning model. It is for informational purposes only, not a clinical diagnosis.";

        // The reference gauge uses a 0–10 scale.
        // Confirm your model's target range before interpreting this gauge.

        const clamped = Math.max(0, Math.min(10, score));

        gaugeFill.style.transition = "none";

        gaugeFill.style.strokeDashoffset = GAUGE_ARC_LENGTH;

        requestAnimationFrame(() => {

            gaugeFill.style.transition = "";

            const offset = GAUGE_ARC_LENGTH * (1 - clamped / 10);

            gaugeFill.style.strokeDashoffset = offset;

        });

        showState("result");
    }


    // -------------------------------------------------
    // Display errors
    // -------------------------------------------------

    function renderError(message) {

        errorCopyEl.textContent = message;

        showState("error");
    }


    // -------------------------------------------------
    // Handle FastAPI validation errors
    // -------------------------------------------------

    function applyServerValidationErrors(detail) {

        if (!Array.isArray(detail)) return false;

        let matched = false;

        detail.forEach((err) => {

            const field = Array.isArray(err.loc)
                ? err.loc[err.loc.length - 1]
                : null;

            const input = field === "stress_level"
                ? stressHiddenInput
                : document.getElementById(field);

            if (input) {

                setFieldError(input, err.msg || "Invalid value.");

                matched = true;
            }
        });

        return matched;
    }


    // -------------------------------------------------
    // Form submission
    // -------------------------------------------------

    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        clearAllErrors();

        const payload = collectPayload();

        const errors = validate(payload);

        if (errors.length > 0) {

            errors.forEach(([input, message]) => {

                if (input) {
                    setFieldError(input, message);
                }

            });

            errors[0][0]?.focus?.();

            return;
        }


        setSubmitting(true);

        showState("loading");


        try {

            const response = await fetch(`${API_BASE}/predict`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(payload)

            });


            // FastAPI validation error

            if (response.status === 422) {

                const body = await response.json();

                const matched = applyServerValidationErrors(body.detail);

                renderError(
                    matched
                        ? "Some inputs were rejected. Please check the highlighted fields."
                        : "Please check your input values and try again."
                );

                return;
            }


            // Other server errors

            if (!response.ok) {

                const body = await response.json().catch(() => null);

                const message = body?.detail
                    ? String(body.detail)
                    : `Server error: ${response.status}`;

                renderError(message);

                return;
            }


            // Successful prediction

            const data = await response.json();

            // IMPORTANT: This key matches your FastAPI response model.

            const score = data.predict_mental_health_score;

            if (typeof score !== "number" || !Number.isFinite(score)) {

                renderError(
                    "Unexpected server response. The prediction score was missing or invalid."
                );

                return;
            }

            renderResult(score);

        }


        // Connection error

        catch (error) {

            console.error("Prediction error:", error);

            renderError(
                "Cannot connect to the FastAPI server. Make sure Uvicorn is running at http://127.0.0.1:8000."
            );

        }


        finally {

            setSubmitting(false);

        }

    });


    // -------------------------------------------------
    // Clear errors when user edits inputs
    // -------------------------------------------------

    form.querySelectorAll("input, select").forEach((el) => {

        el.addEventListener("input", () => {
            clearFieldError(el);
        });

        el.addEventListener("change", () => {
            clearFieldError(el);
        });

    });


    // -------------------------------------------------
    // Reset buttons
    // -------------------------------------------------

    resetBtn.addEventListener("click", () => {

        form.reset();

        segGroup.querySelectorAll(".seg-btn").forEach((btn) => {
            btn.classList.remove("active");
        });

        clearAllErrors();

        showState("idle");

    });


    errorRetryBtn.addEventListener("click", () => {

        showState("idle");

    });

})();