/* UI-03.2 mock authentication shell. No real OAuth, OTP delivery, or authorization. */
(function () {
    "use strict";
    const profiles = {
        director: { name: "کاربر نمونه مدیر", role: "مدیر مجموعه", employeeCode: "E14", email: "director@example.test", phone: "09000000001" },
        admin: { name: "کاربر نمونه مدیر فنی", role: "مدیر فنی سامانه", email: "admin@example.test", phone: "09000000002" },
        area: { name: "کاربر نمونه مسئول حوزه", role: "مسئول گروه", employeeCode: "E25", email: "area@example.test", phone: "09000000003" },
        expert: { name: "کاربر نمونه کارشناس", role: "کارشناس", employeeCode: "E11", email: "expert@example.test", phone: "09000000004" },
        viewer: { name: "کاربر نمونه مشاهده‌گر", role: "مشاهده‌گر", email: "viewer@example.test", phone: "09000000005" }
    };
    const OTP = "246810";
    let method = "email";
    let otpSent = false;
    let currentUser = null;
    const $ = id => document.getElementById(id);
    const gate = $("auth-gate");
    const userSelect = $("auth-test-user");
    const destination = $("auth-destination");
    const feedback = $("auth-feedback");
    const otpArea = $("auth-otp-area");

    function selectedProfile() { return profiles[userSelect.value] || profiles.expert; }
    function updateDestination() {
        const p = selectedProfile();
        destination.value = method === "email" ? p.email : p.phone;
        $("auth-destination-label").textContent = method === "email" ? "نشانی ایمیل" : "شماره تلفن همراه";
        destination.placeholder = method === "email" ? "name@example.com" : "09xxxxxxxxx";
        otpSent = false; otpArea.hidden = true;
    }
    function setSessionMenu(open) {
        const menu = $("auth-session-menu");
        const trigger = $("auth-session-trigger");
        menu.hidden = !open;
        trigger.setAttribute("aria-expanded", open ? "true" : "false");
    }
    const SESSION_KEY = "PRA.MockAuth.Session.v1";

    function saveSession(user) {
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(user)); }
        catch (error) { console.warn("Mock session could not be persisted.", error); }
    }
    function clearSavedSession() {
        try { localStorage.removeItem(SESSION_KEY); }
        catch (error) { console.warn("Mock session could not be cleared.", error); }
    }
    function applySession(user, announce) {
        currentUser = user;
        gate.hidden = true;
        $("auth-session").hidden = false;
        $("auth-session-detail-name").textContent = user.name;
        $("auth-session-detail-role").textContent = user.role;
        $("auth-session-detail-provider").textContent = user.provider;
        $("auth-session-detail-contact").textContent = user.method === "sms" ? user.phone : user.email;
        setSessionMenu(false);
        document.body.classList.add("is-authenticated-mock");
        if (announce) {
            window.dispatchEvent(new CustomEvent("pra:mock-auth-changed", { detail: currentUser }));
        }
    }
    function enter(provider) {
        const p = selectedProfile();
        const user = {
            ...p,
            profileKey: userSelect.value,
            method: method === "sms" ? "sms" : "email",
            provider: provider,
            isMock: true,
            authenticatedAt: new Date().toISOString()
        };
        saveSession(user);
        applySession(user, true);
    }
    function restoreSession() {
        try {
            const raw = localStorage.getItem(SESSION_KEY);
            if (!raw) return false;
            const saved = JSON.parse(raw);
            const profile = profiles[saved.profileKey];
            if (!profile || saved.isMock !== true || typeof saved.provider !== "string") {
                clearSavedSession();
                return false;
            }
            const restored = {
                ...profile,
                profileKey: saved.profileKey,
                method: saved.method === "sms" ? "sms" : "email",
                provider: saved.provider,
                isMock: true,
                authenticatedAt: saved.authenticatedAt || new Date().toISOString()
            };
            userSelect.value = restored.profileKey;
            method = restored.method;
            document.querySelectorAll("[data-auth-method]").forEach(btn =>
                btn.classList.toggle("is-active", btn.getAttribute("data-auth-method") === method));
            updateDestination();
            applySession(restored, true);
            return true;
        } catch (error) {
            console.warn("Mock session restore failed.", error);
            clearSavedSession();
            return false;
        }
    }
    function signOut() {
        currentUser = null;
        clearSavedSession();
        setSessionMenu(false);
        $("auth-session").hidden = true;
        gate.hidden = false;
        document.body.classList.remove("is-authenticated-mock");
        otpArea.hidden = true;
        otpSent = false;
        $("auth-otp").value = "";
        feedback.textContent = "از حساب آزمایشی خارج شدید. برای ادامه دوباره وارد شوید.";
        window.dispatchEvent(new CustomEvent("pra:mock-auth-changed", { detail: null }));
    }
    $("auth-session-trigger").addEventListener("click", () => {
        setSessionMenu($("auth-session-menu").hidden);
    });
    $("auth-sign-out").addEventListener("click", signOut);
    document.addEventListener("click", event => {
        const session = $("auth-session");
        if (!session.hidden && !session.contains(event.target)) setSessionMenu(false);
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") setSessionMenu(false);
    });
    userSelect.addEventListener("change", updateDestination);
    document.querySelectorAll("[data-auth-method]").forEach(btn => btn.addEventListener("click", () => {
        method = btn.getAttribute("data-auth-method");
        document.querySelectorAll("[data-auth-method]").forEach(x => x.classList.toggle("is-active", x === btn));
        updateDestination();
    }));
    $("auth-microsoft").addEventListener("click", () => enter("Microsoft (شبیه‌سازی)"));
    $("auth-google").addEventListener("click", () => enter("Google (شبیه‌سازی)"));
    $("auth-send-code").addEventListener("click", () => {
        const value = destination.value.trim();
        if (!value) { feedback.textContent = "ابتدا ایمیل یا شماره همراه را وارد کنید."; return; }
        otpSent = true; otpArea.hidden = false; $("auth-otp").value = "";
        feedback.textContent = method === "email" ? "ارسال ایمیل شبیه‌سازی شد؛ کد در همین صفحه نمایش داده شده است." : "ارسال پیامک شبیه‌سازی شد؛ کد در همین صفحه نمایش داده شده است.";
    });
    $("auth-verify-code").addEventListener("click", () => {
        if (!otpSent) { feedback.textContent = "ابتدا درخواست کد ورود را ثبت کنید."; return; }
        if ($("auth-otp").value.trim() !== OTP) { feedback.textContent = "کد واردشده صحیح نیست. کد آزمایشی نمایش‌داده‌شده را وارد کنید."; return; }
        enter(method === "email" ? "کد ایمیل (شبیه‌سازی)" : "کد پیامک (شبیه‌سازی)");
    });
    updateDestination();
    window.PraMockAuth = {
        getCurrentUser: () => currentUser,
        profiles: profiles,
        isMockMode: true,
        signOut: signOut,
        requireSession: () => !!currentUser
    };
    restoreSession();
})();
