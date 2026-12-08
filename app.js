
let config;
let tasks = [];

const taskForm = document.getElementById("task-form");
const taskList = document.getElementById("task-list");
const titleInput = document.getElementById("task-title");
const descriptionInput = document.getElementById("task-description");
const taskId = document.getElementById("taskId");
const submitButton = document.getElementById("task-submit");
const cancelButton = document.getElementById("cancelButton");
const statusMessage = document.getElementById("status-message");
const formTitle = document.getElementById("formTitle");

function showMessage(message, type = "success") {
    statusMessage.textContent = message;
    statusMessage.className = type;
}

async function apiRequest(method = "GET", query = "", body = null) {
    const url = `${config.supabaseUrl}/rest/v1/${config.tableName}${query}`;

    const options = {
        method: method,
        headers: {
            "apikey": config.supabasePublishableKey,
            "Content-Type": "application/json",
            "Prefer": "return=representation"
        }
    };

    if (body !== null) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
        throw new Error(await response.text());
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

async function loadTasks() {
    try {
        tasks = await apiRequest(
            "GET",
            "?select=*&order=id.desc"
        );

        renderTasks();
        showMessage("Tasks loaded successfully.");
    } catch (error) {
        showMessage("Failed to load tasks: " + error.message, "error");
    }
}

function createButton(text, className, action) {
    const button = document.createElement("button");
    button.textContent = text;
    button.className = className;
    button.addEventListener("click", action);
    return button;
}

function renderTasks() {
    taskList.replaceChildren();

    if (tasks.length === 0) {
        taskList.textContent = "No tasks available. Add your first task!";
        return;
    }

    tasks.forEach(task => {
        const card = document.createElement("div");

        card.className = task.completed
            ? "task-card task-item completed"
            : "task-card task-item";

        card.dataset.id = task.id; card.dataset.id = task.id; const heading = document.createElement("h3"); heading.className = "task-title"; heading.className = "task-title";
        heading.textContent = task.title;

        const description = document.createElement("p"); description.className = "task-description"; description.className = "task-description";
        description.textContent =
            task.description || "No description";

        const status = document.createElement("p"); status.className = "task-status"; status.className = "task-status";
        status.textContent = task.completed
            ? "Status: Completed"
            : "Status: Incomplete";

        const actions = document.createElement("div");
        actions.className = "task-actions";

        actions.append(
            createButton(
                task.completed ? "Mark Incomplete" : "Mark Complete",
                "complete-btn toggle-task",
                () => toggleTask(task.id, task.completed)
            ),
            createButton(
                "Edit",
                "edit-btn edit-task",
                () => editTask(task.id)
            ),
            createButton(
                "Delete",
                "delete-btn delete-task",
                () => deleteTask(task.id)
            )
        );

        card.append(heading, description, status, actions);
        taskList.appendChild(card);
    });
}

taskForm.addEventListener("submit", async event => {
    event.preventDefault();

    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();

    if (!title) {
        showMessage("Please enter a task title.", "error");
        return;
    }

    submitButton.disabled = true;

    try {
        if (taskId.value) {
            await apiRequest(
                "PATCH",
                `?id=eq.${taskId.value}`,
                { title, description }
            );

            resetForm();
            await loadTasks();
            showMessage("Task updated successfully.");
        } else {
            await apiRequest("POST", "", {
                title,
                description,
                completed: false
            });

            resetForm();
            await loadTasks();
            showMessage("Task created successfully.");
        }
    } catch (error) {
        showMessage("Operation failed: " + error.message, "error");
    } finally {
        submitButton.disabled = false;
    }
});

function editTask(id) {
    const task = tasks.find(item => item.id === id);

    if (!task) return;

    taskId.value = task.id;
    titleInput.value = task.title;
    descriptionInput.value = task.description || "";

    formTitle.textContent = "Edit Task";
    submitButton.textContent = "Update Task";
    cancelButton.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
    titleInput.focus();
}

async function toggleTask(id, completed) {
    try {
        await apiRequest(
            "PATCH",
            `?id=eq.${id}`,
            { completed: !completed }
        );

        await loadTasks();
        showMessage("Task status updated.");
    } catch (error) {
        showMessage("Update failed: " + error.message, "error");
    }
}

async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        await apiRequest("DELETE", `?id=eq.${id}`);

        if (taskId.value === String(id)) {
            resetForm();
        }

        await loadTasks();
        showMessage("Task deleted successfully.");
    } catch (error) {
        showMessage("Delete failed: " + error.message, "error");
    }
}

function resetForm() {
    taskForm.reset();
    taskId.value = "";
    formTitle.textContent = "Create a New Task";
    submitButton.textContent = "Add Task";
    cancelButton.hidden = true;
}

cancelButton.addEventListener("click", resetForm);

document.getElementById("refreshButton")
    .addEventListener("click", loadTasks);

async function initialize() {
    try {
        const response = await fetch("config.json");

        if (!response.ok) {
            throw new Error("Configuration file not found.");
        }

        config = await response.json();

        await loadTasks();
    } catch (error) {
        showMessage("Connection failed: " + error.message, "error");
    }
}

initialize();
