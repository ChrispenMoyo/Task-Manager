// Simple Task Manager - vanilla JS
// Features: add, delete, toggle complete, persistence via localStorage

const STORAGE_KEY = 'task-manager.tasks.v1'
const THEME_KEY = 'task-manager.theme.v1'

const $ = selector => document.querySelector(selector)
const qs = selector => document.querySelectorAll(selector)

const taskForm = $('#task-form')
const taskInput = $('#task-input')
const taskList = $('#task-list')
const emptyState = $('#empty-state')
const clearCompletedBtn = $('#clear-completed')
const clearAllBtn = $('#clear-all')
const filterButtons = () => document.querySelectorAll('.filter-btn')

let tasks = []
let currentFilter = 'all' // all | completed | pending

// --- Utils ---
function save(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
}
function load(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY)
    tasks = raw ? JSON.parse(raw) : []
  }catch(e){
    tasks = []
    console.error('Failed to parse tasks from localStorage', e)
  }
}
function uid(){
  return Date.now().toString(36) + Math.random().toString(36).slice(2,8)
}

// Theme helpers
function applyTheme(theme){
  const root = document.documentElement
  if(theme === 'light'){
    root.setAttribute('data-theme','light')
  }else{
    root.setAttribute('data-theme','dark')
  }
  const btn = document.getElementById('theme-toggle')
  if(btn){
    const pressed = theme === 'light'
    btn.setAttribute('aria-pressed', pressed ? 'true' : 'false')
    btn.textContent = pressed ? '☀️' : '🌙'
  }
}

function loadTheme(){
  try{
    const t = localStorage.getItem(THEME_KEY) || 'dark'
    applyTheme(t)
    return t
  }catch(e){
    console.error('Failed to load theme', e)
    applyTheme('dark')
    return 'dark'
  }
}

function saveTheme(theme){
  try{ localStorage.setItem(THEME_KEY, theme) }catch(e){/* ignore */}
}

// --- Rendering ---
function render(){
  taskList.innerHTML = ''
  const visible = tasks.filter(t => {
    if(currentFilter === 'all') return true
    if(currentFilter === 'completed') return t.completed
    if(currentFilter === 'pending') return !t.completed
    return true
  })

  if(visible.length === 0){
    emptyState.hidden = false
    return
  }
  emptyState.hidden = true

  const frag = document.createDocumentFragment()
  visible.forEach(task => {
    const li = document.createElement('li')
    li.className = 'task-item'
    li.setAttribute('data-id', task.id)

    const left = document.createElement('div')
    left.className = 'task-left'

    const chk = document.createElement('button')
    chk.className = 'chk'
    chk.setAttribute('aria-pressed', task.completed ? 'true' : 'false')
    chk.setAttribute('aria-label', task.completed ? 'Mark as incomplete' : 'Mark as complete')
    chk.setAttribute('title', task.completed ? 'Mark as incomplete' : 'Mark as complete')

    chk.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M20 6L9 17L4 12" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`

    const title = document.createElement('div')
    title.className = 'task-title'
    title.textContent = task.title
    title.setAttribute('tabindex', '0')
    title.setAttribute('role', 'checkbox')
    title.setAttribute('aria-checked', task.completed ? 'true' : 'false')

    const right = document.createElement('div')
    right.className = 'task-actions'

    const del = document.createElement('button')
    del.className = 'icon-btn'
    del.setAttribute('aria-label', `Delete ${task.title}`)
    del.title = 'Delete'
    del.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M3 6h18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M8 6v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M10 11v6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M14 11v6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`

    left.appendChild(chk)
    left.appendChild(title)
    li.appendChild(left)
    right.appendChild(del)
    li.appendChild(right)

    // reflect completed state
    if(task.completed){
      title.setAttribute('aria-checked', 'true')
    }

    frag.appendChild(li)
  })
  taskList.appendChild(frag)
}

// --- Actions ---
function addTask(title){
  const text = String(title || '').trim()
  if(!text) return
  const t = {id: uid(), title: text, completed: false, created: new Date().toISOString()}
  tasks.unshift(t)
  save()
  render()
}
function deleteTask(id){
  tasks = tasks.filter(t => t.id !== id)
  save()
  render()
}
function toggleTask(id){
  tasks = tasks.map(t => t.id === id ? {...t, completed: !t.completed} : t)
  save()
  render()
}
function clearCompleted(){
  tasks = tasks.filter(t => !t.completed)
  save()
  render()
}
function clearAll(){
  if(!confirm('Clear all tasks? This cannot be undone.')) return
  tasks = []
  save()
  render()
}

function setFilter(filter){
  currentFilter = filter
  // update aria-pressed on buttons
  filterButtons().forEach(btn => {
    const f = btn.getAttribute('data-filter')
    const pressed = f === currentFilter
    btn.setAttribute('aria-pressed', pressed ? 'true' : 'false')
    if(pressed) btn.classList.add('active')
    else btn.classList.remove('active')
  })
  render()
}

// --- Event wiring ---
function onSubmit(e){
  e.preventDefault()
  const val = taskInput.value
  if(!val || !val.trim()){
    taskInput.focus()
    return
  }
  addTask(val)
  taskForm.reset()
  taskInput.focus()
}

function onListClick(e){
  const btn = e.target.closest('button')
  const li = e.target.closest('.task-item')
  if(!li) return
  const id = li.getAttribute('data-id')
  if(!btn) return

  if(btn.classList.contains('chk')){
    toggleTask(id)
  }else if(btn.classList.contains('icon-btn')){
    deleteTask(id)
  }
}

function onListKeydown(e){
  const li = e.target.closest('.task-item')
  if(!li) return
  const id = li.getAttribute('data-id')
  if(e.key === ' ' || e.key === 'Enter'){
    e.preventDefault()
    toggleTask(id)
  }
}

// init
function init(){
  load()
  render()

  // apply saved theme
  let currentTheme = loadTheme()

  taskForm.addEventListener('submit', onSubmit)
  taskList.addEventListener('click', onListClick)
  taskList.addEventListener('keydown', onListKeydown)
  clearCompletedBtn.addEventListener('click', clearCompleted)
  clearAllBtn.addEventListener('click', clearAll)

  // filter buttons
  filterButtons().forEach(btn => {
    btn.addEventListener('click', () => {
      const f = btn.getAttribute('data-filter')
      setFilter(f)
    })
  })

  // ensure UI reflects initial filter
  setFilter(currentFilter)

  // theme toggle wiring
  const themeToggle = document.getElementById('theme-toggle')
  if(themeToggle){
    themeToggle.addEventListener('click', () => {
      currentTheme = currentTheme === 'light' ? 'dark' : 'light'
      applyTheme(currentTheme)
      saveTheme(currentTheme)
    })
  }

  // accessibility: allow focusing entire li
  taskList.addEventListener('focusin', e => {
    const li = e.target.closest('.task-item')
    if(li) li.classList.add('focused')
  })
  taskList.addEventListener('focusout', e => {
    const li = e.target.closest('.task-item')
    if(li) li.classList.remove('focused')
  })
}

document.addEventListener('DOMContentLoaded', init)