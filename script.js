
const ACCOUNTS_KEY = "novoLarDemoAccounts";
const SESSION_KEY = "novoLarDemoSession";

// ELEMENTOS PRINCIPAIS
const authScreen = document.getElementById("authScreen");
const appShell = document.getElementById("appShell");

const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");


// CONTROLE DAS PÁGINAS
const pages = [...document.querySelectorAll(".page")];
const navLinks = [...document.querySelectorAll("[data-page]")];

const crumb = document.getElementById("pageCrumb");

const pageNames = {
    inicio: "Início",
    jornada: "Minha jornada",
    documentos: "Documentos",
    perfis: "Perfis afetivos",
    agenda: "Agenda",
    mensagens: "Mensagens",
    perfil: "Meu perfil",
    projeto: "Projeto Novo Lar"
};


// CONTAS
function getAccounts() {
    try {
        const accounts = JSON.parse(
            localStorage.getItem(ACCOUNTS_KEY) || "[]"
        );

        return Array.isArray(accounts) ? accounts : [];
    } catch {
        return [];
    }
}

function saveAccounts(accounts) {
    localStorage.setItem(
        ACCOUNTS_KEY,
        JSON.stringify(accounts)
    );
}

function getAccount() {
    try {
        const session = JSON.parse(
            sessionStorage.getItem(SESSION_KEY) || "null"
        );

        if (!session) return null;

        return getAccounts().find(
            account => account.email === session.email
        ) || null;

    } catch {
        return null;
    }
}


// ALTERNAR LOGIN E CADASTRO
function setAuthMode(mode) {
    const isLogin = mode === "login";

    loginTab.classList.toggle("active", isLogin);
    registerTab.classList.toggle("active", !isLogin);

    loginForm.hidden = !isLogin;
    registerForm.hidden = isLogin;

    authTitle.textContent = isLogin
        ? "Que bom ter você aqui."
        : "Vamos criar seu acesso.";

    authSubtitle.textContent = isLogin
        ? "Entre na sua conta para acompanhar sua jornada."
        : "Preencha os dados para criar seu perfil.";

    document.getElementById("loginError").textContent = "";
    document.getElementById("registerError").textContent = "";
}

loginTab.addEventListener("click", () => {
    setAuthMode("login");
});

registerTab.addEventListener("click", () => {
    setAuthMode("register");
});


// PROTEÇÃO DEMONSTRATIVA DA SENHA
async function hashPassword(password, saltHex) {
    if (!window.crypto?.subtle) {
        throw new Error(
            "Abra o projeto pelo Live Server."
        );
    }

    const encoder = new TextEncoder();

    const salt = saltHex
        ? Uint8Array.from(
            saltHex.match(/.{1,2}/g).map(x => parseInt(x, 16))
        )
        : crypto.getRandomValues(new Uint8Array(16));

    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const bits = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: salt,
            iterations: 120000,
            hash: "SHA-256"
        },
        key,
        256
    );

    const hash = Array.from(new Uint8Array(bits))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

    return {
        hash,
        salt: Array.from(salt)
            .map(b => b.toString(16).padStart(2, "0"))
            .join("")
    };
}


// CADASTRO
registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document
        .getElementById("registerName")
        .value.trim();

    const email = document
        .getElementById("registerEmail")
        .value.trim()
        .toLowerCase();

    const password = document
        .getElementById("registerPassword").value;

    const confirm = document
        .getElementById("registerConfirm").value;

    const error = document.getElementById("registerError");

    error.textContent = "";

    if (!name) {
        error.textContent = "Informe seu nome.";
        return;
    }

    if (password.length < 6) {
        error.textContent =
            "A senha precisa ter pelo menos 6 caracteres.";
        return;
    }

    if (password !== confirm) {
        error.textContent = "As senhas não coincidem.";
        return;
    }

    const accounts = getAccounts();

    if (accounts.some(account => account.email === email)) {
        error.textContent = "Este e-mail já está cadastrado.";
        return;
    }

    try {
        const secured = await hashPassword(password);

        const account = {
            name,
            email,
            passwordHash: secured.hash,
            passwordSalt: secured.salt
        };

        accounts.push(account);
        saveAccounts(accounts);

        registerForm.reset();

        enterApp(account);

    } catch (err) {
        error.textContent =
            err.message || "Não foi possível criar a conta.";
    }
});


// LOGIN
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document
        .getElementById("loginEmail")
        .value.trim()
        .toLowerCase();

    const password = document
        .getElementById("loginPassword").value;

    const error = document.getElementById("loginError");

    error.textContent = "";

    const account = getAccounts().find(
        account => account.email === email
    );

    if (!account) {
        error.textContent =
            "Conta não encontrada. Crie uma conta primeiro.";
        return;
    }

    try {
        const secured = await hashPassword(
            password,
            account.passwordSalt
        );

        if (secured.hash !== account.passwordHash) {
            error.textContent = "Senha incorreta.";
            return;
        }

        loginForm.reset();
        enterApp(account);

    } catch (err) {
        error.textContent =
            err.message || "Não foi possível entrar.";
    }
});


// ENTRAR NO SISTEMA
function enterApp(account) {
    sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
            name: account.name,
            email: account.email
        })
    );

    authScreen.hidden = true;
    appShell.hidden = false;

    const firstName =
        account.name.trim().split(/\s+/)[0] || "Visitante";

    document.getElementById("welcomeName").textContent = firstName;
    document.getElementById("topUser").textContent = firstName;

    document.getElementById("topAvatar").textContent =
        firstName[0].toUpperCase();

    document.getElementById("profileName").value = account.name;

    document.getElementById("profileNameTitle").textContent =
        account.name;

    showPage("inicio");
}


// SAIR DO SISTEMA
function leaveApp() {
    sessionStorage.removeItem(SESSION_KEY);

    appShell.hidden = true;
    authScreen.hidden = false;

    loginForm.reset();
    registerForm.reset();

    setAuthMode("login");
}

document.getElementById("logoutBtn")
    .addEventListener("click", leaveApp);


// NAVEGAÇÃO
function showPage(name) {
    pages.forEach(page => {
        page.classList.toggle(
            "active",
            page.id === `page-${name}`
        );
    });

    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === name
        );
    });

    crumb.textContent = pageNames[name] || "Início";

    document.getElementById("sidebar")
        .classList.remove("open");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const page = link.dataset.page;

        if (pageNames[page]) {
            showPage(page);
        }
    });
});


// MENU PARA CELULAR
document.getElementById("mobileMenu")
    .addEventListener("click", () => {
        document.getElementById("sidebar")
            .classList.toggle("open");
    });


// NOTIFICAÇÕES
let toastTimer;

function toast(message) {
    const element = document.getElementById("toast");

    element.textContent = message;
    element.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        element.classList.remove("show");
    }, 2600);
}

document.getElementById("notificationBtn")
    .addEventListener("click", () => {
        toast("Você não tem novas notificações.");
    });


// ASSISTENTE LIA
const liaBody = document.getElementById("liaBody");

function liaReply(question) {
    const normalized = question.trim().toLowerCase();

    let answer = "Olá! Sou a Lia. Posso ajudar você a encontrar as áreas do Novo Lar.";

    if (normalized.includes("documento")) {
        answer = "Acesse a área Documentos pelo menu para conferir os arquivos.";
    } else if (
        normalized.includes("jornada") ||
        normalized.includes("etapas")
    ) {
        answer = "Na área Minha jornada você acompanha as etapas do processo.";
    } else if (normalized.includes("agenda")) {
        answer = "Na Agenda você encontra seus compromissos e lembretes.";
    } else if (
        normalized.includes("perfil") ||
        normalized.includes("história")
    ) {
        answer = "A área Perfis afetivos apresenta exemplos demonstrativos.";
    } else if (
        normalized.includes("bom dia") ||
        normalized.includes("olá") ||
        normalized.includes("oi")
    ) {
        answer = "Olá! Que bom ter você aqui. Como posso ajudar?";
    }

    const user = document.createElement("div");
    user.className = "bubble sent";
    user.textContent = question;

    liaBody.appendChild(user);

    const bot = document.createElement("div");
    bot.className = "bubble received";
    bot.textContent = answer;

    liaBody.appendChild(bot);

    liaBody.scrollTop = liaBody.scrollHeight;
}

document.querySelectorAll("[data-open-chat]")
    .forEach(button => {
        button.addEventListener("click", () => {
            document.getElementById("liaWidget")
                .classList.add("open");
        });
    });

document.getElementById("closeChat")
    .addEventListener("click", () => {
        document.getElementById("liaWidget")
            .classList.remove("open");
    });

document.querySelectorAll(".suggestions button")
    .forEach(button => {
        button.addEventListener("click", () => {
            liaReply(button.textContent);
        });
    });

document.getElementById("liaForm")
    .addEventListener("submit", event => {
        event.preventDefault();

        const input = document.getElementById("liaInput");
        const message = input.value.trim();

        if (!message) return;

        liaReply(message);
        input.value = "";
    });


// AGENDA
document.getElementById("addCalendar")
    .addEventListener("click", () => {
        toast("Lembrete adicionado à agenda demonstrativa.");
    });


// ATUALIZAR PERFIL
document.getElementById("profileForm")
    .addEventListener("submit", event => {
        event.preventDefault();

        const account = getAccount();

        if (!account) {
            toast("Entre na sua conta novamente.");
            return;
        }

        account.name =
            document.getElementById("profileName")
                .value.trim() || "Visitante";

        const accounts = getAccounts();

        const index = accounts.findIndex(
            item => item.email === account.email
        );

        if (index !== -1) {
            accounts[index] = account;
            saveAccounts(accounts);
        }

        sessionStorage.setItem(
            SESSION_KEY,
            JSON.stringify({
                name: account.name,
                email: account.email
            })
        );

        const firstName = account.name.split(/\s+/)[0];

        document.getElementById("profileNameTitle").textContent =
            account.name;

        document.getElementById("welcomeName").textContent =
            firstName;

        document.getElementById("topUser").textContent =
            firstName;

        document.getElementById("topAvatar").textContent =
            firstName[0].toUpperCase();

        toast("Perfil atualizado!");
    });


// FOTO DE PERFIL
document.getElementById("photoUpload")
    .addEventListener("change", event => {
        const file = event.target.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            toast("Selecione um arquivo de imagem.");
            return;
        }

        const url = URL.createObjectURL(file);

        document.getElementById("profilePhoto").src = url;

        toast("Foto atualizada na visualização.");
    });


// FILTRO DE DOCUMENTOS
document.getElementById("docFilter")
    .addEventListener("change", event => {
        const filter = event.target.value;

        document.querySelectorAll(".doc-row").forEach(row => {
            const status = row.dataset.status;

            row.style.display =
                filter === "todos" || filter === status
                    ? "flex"
                    : "none";
        });
    });


// ENVIO DEMONSTRATIVO DE DOCUMENTOS
document.getElementById("fileUpload")
    .addEventListener("change", event => {
        const file = event.target.files[0];

        if (!file) return;

        const allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png"
        ];

        if (!allowedTypes.includes(file.type)) {
            toast("Formato não permitido. Use PDF, JPG ou PNG.");
            event.target.value = "";
            return;
        }

        const row = document.createElement("div");
        row.className = "doc-row";
        row.dataset.status = "pendente";

        const icon = document.createElement("span");
        icon.className = "file-icon";
        icon.textContent = file.type === "application/pdf"
            ? "PDF"
            : "IMG";

        const info = document.createElement("div");

        const title = document.createElement("b");
        title.textContent = file.name;

        const description = document.createElement("small");
        description.textContent =
            `${(file.size / 1024).toFixed(0)} KB • Demonstração`;

        info.appendChild(title);
        info.appendChild(description);

        const status = document.createElement("span");
        status.className = "status status-progress";
        status.textContent = "PENDENTE";

        row.appendChild(icon);
        row.appendChild(info);
        row.appendChild(status);

        document.getElementById("docList").appendChild(row);

        toast("Arquivo adicionado à lista demonstrativa.");

        event.target.value = "";
    });


// BUSCA DE PERFIS
function filterProfiles() {
    const search = document.getElementById("profileSearch")
        .value.toLowerCase();

    const age = document.getElementById("ageFilter").value;

    document.querySelectorAll(".profile-card").forEach(card => {
        const text = card.textContent.toLowerCase();

        const matchesSearch = text.includes(search);

        const matchesAge =
            age === "todos" || card.dataset.age === age;

        card.style.display =
            matchesSearch && matchesAge ? "" : "none";
    });
}

document.getElementById("profileSearch")
    .addEventListener("input", filterProfiles);

document.getElementById("ageFilter")
    .addEventListener("change", filterProfiles);


// MODAL DOS PERFIS
const modalBackdrop = document.getElementById("modalBackdrop");
const modalContent = document.getElementById("modalContent");

document.querySelectorAll(".profile-more")
    .forEach(button => {
        button.addEventListener("click", () => {
            const profile = button.dataset.profile;

            modalContent.innerHTML = `
                <span class="eyebrow">PERFIL DEMONSTRATIVO</span>
                <h2>${profile}</h2>
                <p>
                    Este é um perfil fictício utilizado apenas
                    para demonstrar a organização das informações
                    na plataforma Novo Lar.
                </p>
                <p>
                    Informações reais devem ser tratadas somente
                    pelos profissionais e canais oficiais autorizados.
                </p>
            `;

            modalBackdrop.classList.add("open");
        });
    });

document.getElementById("modalClose")
    .addEventListener("click", () => {
        modalBackdrop.classList.remove("open");
    });

modalBackdrop.addEventListener("click", event => {
    if (event.target === modalBackdrop) {
        modalBackdrop.classList.remove("open");
    }
});


// MÓDULOS DA JORNADA
const modulesPanel = document.getElementById("modulesPanel");

document.getElementById("openModules")
    .addEventListener("click", () => {
        modulesPanel.hidden = false;
        modulesPanel.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    });

document.getElementById("closeModules")
    .addEventListener("click", () => {
        modulesPanel.hidden = true;
    });


// MENSAGENS DA EQUIPE
document.getElementById("teamChatForm")
    .addEventListener("submit", event => {
        event.preventDefault();

        const input = document.getElementById("teamMessage");
        const message = input.value.trim();

        if (!message) return;

        const bubble = document.createElement("div");
        bubble.className = "bubble sent";
        bubble.textContent = message;

        const chat = document.getElementById("teamChat");
        chat.appendChild(bubble);

        const response = document.createElement("div");
        response.className = "bubble received";
        response.textContent =
            "Sua mensagem foi registrada nesta demonstração. Para atendimento real, procure os canais oficiais.";

        chat.appendChild(response);

        chat.scrollTop = chat.scrollHeight;

        input.value = "";
    });


// INICIALIZAÇÃO DO SISTEMA
const savedAccount = getAccount();

if (savedAccount) {
    enterApp(savedAccount);
} else {
    authScreen.hidden = false;
    appShell.hidden = true;
    setAuthMode("login");
}

// No trecho de enterApp(account), adicione a linha do e-mail:
function enterApp(account) {
    sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
            name: account.name,
            email: account.email
        })
    );

    authScreen.hidden = true;
    appShell.hidden = false;

    const firstName =
        account.name.trim().split(/\s+/)[0] || "Visitante";

    document.getElementById("welcomeName").textContent = firstName;
    document.getElementById("topUser").textContent = firstName;
    document.getElementById("topAvatar").textContent =
        firstName[0].toUpperCase();

    document.getElementById("profileName").value = account.name;
    document.getElementById("profileEmail").value = account.email;
    document.getElementById("profileNameTitle").textContent =
        account.name;

    showPage("inicio");
}

// Atualiza os contadores de documentos recebidos e pendentes
const receivedEl = document.getElementById("docReceivedCount");
const pendingEl = document.getElementById("docPendingCount");
const navCountEl = document.getElementById("docNavCount");

if (receivedEl) receivedEl.textContent = Number(receivedEl.textContent) + 1;
if (pendingEl) pendingEl.textContent = Number(pendingEl.textContent) + 1;
if (navCountEl) navCountEl.textContent = Number(navCountEl.textContent) + 1;