// Load jsdom to test DOM rendering
const fs = require('fs');
const script = fs.readFileSync('./script.js', 'utf8');
// Extract createTaskElement function (simplified)
const task = {
    id: 1,
    text: 'Test task',
    priority: 'medium',
    dueDate: null,
    completed: false,
    subtasks: [
        { id: 101, text: 'Subtask 1', completed: false },
        { id: 102, text: 'Subtask 2', completed: true }
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
};
// Mock DOM environment
global.document = {
    createElement: () => ({ innerHTML: '', className: '', dataset: {}, addEventListener: () => {}, querySelector: () => null, querySelectorAll: () => [] }),
    createTextNode: () => ({})
};
global.localStorage = {
    getItem: () => null,
    setItem: () => {}
};
// Eval the script (might fail due to DOM dependencies)
console.log('Testing syntax only');
