const loginForm = document.getElementById("login-form");
const loginBtn = document.getElementById("login-btn");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const errorBox = document.getElementById("login-error");

function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
}

function clearError() {
    errorBox.textContent = "";
    errorBox.hidden = true;
}

usernameInput.addEventListener("input", clearError);
passwordInput.addEventListener("input", clearError);

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
        showError("Enter both your username and password.");
        return;
    }

    loginBtn.disabled = true;
    loginBtn.textContent = "Signing in...";

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        if (response.ok) {
            window.location.href = "/gallery";
            return;
        }

        let message = "Invalid username or password.";
        try {
            const data = await response.json();
            if (data && data.message) message = data.message;
        } catch {
            // Keep default message if response is not JSON
        }
        showError(message);
        passwordInput.select();
    } catch (error) {
        console.error("Login request failed:", error);
        showError("Could not reach the server. Please try again.");
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = "Sign in";
    }
});
