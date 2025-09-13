class CalendarSystem {
    constructor() {
        this.currentDate = new Date();
        this.tasks = this.loadTasks();
        this.dayNotes = this.loadDayNotes();
        this.calendarData = this.loadCalendarData();
        this.currentTaskIndex = 0;
        this.selectedDate = null;
        
        this.initializeElements();
        this.setupEventListeners();
        this.setupMobileFeatures();
        this.registerServiceWorker();
        this.renderCalendar();
        this.processRepeatingNotes();
    }

    initializeElements() {
        this.currentMonthEl = document.getElementById('currentMonth');
        this.calendarGridEl = document.getElementById('calendarGrid');
        this.showNotesToggle = document.getElementById('showNotesToggle'); // May be null
        
        // Modal elements
        this.noteModal = document.getElementById('noteModal');
        this.modalTitle = document.getElementById('modalTitle');
        this.modalDate = document.getElementById('modalDate');
        this.modalNotes = document.getElementById('modalNotes');
        this.addNoteToDayBtn = document.getElementById('addNoteToDay');
        this.closeModal = document.querySelector('.close');
        
        // Add note form elements
        this.addNoteForm = document.getElementById('addNoteForm');
        this.newNoteTitle = document.getElementById('newNoteTitle');
        this.newNoteContent = document.getElementById('newNoteContent');
        this.newNoteRepeat = document.getElementById('newNoteRepeat');
        this.newTaskColor = document.getElementById('newTaskColor');
        this.showInDayToggle = document.getElementById('showInDayToggle');
        this.saveNoteBtn = document.getElementById('saveNote');
        this.cancelNoteBtn = document.getElementById('cancelNote');
    }

    setupEventListeners() {
        // No more button event listeners - swipe only for navigation
        
        // Note event listeners
        if (this.addNoteToDayBtn) {
            this.addNoteToDayBtn.addEventListener('click', () => this.showAddNoteForm());
        }
        if (this.saveNoteBtn) {
            this.saveNoteBtn.addEventListener('click', () => this.saveNewNote());
        }
        if (this.cancelNoteBtn) {
            this.cancelNoteBtn.addEventListener('click', () => this.hideAddNoteForm());
        }
        if (this.closeModal) {
            this.closeModal.addEventListener('click', () => this.closeNoteModal());
        }
        
        // Keyboard support for note form
        if (this.newNoteTitle) {
            this.newNoteTitle.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.newNoteContent.focus();
            });
        }
        
        if (this.newNoteContent) {
            this.newNoteContent.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && e.ctrlKey) {
                    this.saveNewNote();
                }
            });
        }
        
        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target === this.noteModal) {
                this.closeNoteModal();
            }
        });
        
        // Remove global toggle - now using per-note toggle
    }

    setupMobileFeatures() {
        // Add mobile-specific features
        this.addTouchGestures();
        this.addMobileViewportFix();
        this.addMobileKeyboardHandling();
    }

    addTouchGestures() {
        let startX = 0;
        let startY = 0;
        let isScrolling = false;
        
        // Swipe gestures for month navigation
        this.calendarGridEl.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            isScrolling = false;
        });
        
        this.calendarGridEl.addEventListener('touchmove', (e) => {
            if (!startX || !startY) return;
            
            const currentX = e.touches[0].clientX;
            const currentY = e.touches[0].clientY;
            
            const diffX = Math.abs(currentX - startX);
            const diffY = Math.abs(currentY - startY);
            
            // If vertical movement is greater, it's scrolling
            if (diffY > diffX) {
                isScrolling = true;
            }
        });
        
        this.calendarGridEl.addEventListener('touchend', (e) => {
            if (!startX || !startY || isScrolling) return;
            
            const endX = e.changedTouches[0].clientX;
            const endY = e.changedTouches[0].clientY;
            
            const diffX = startX - endX;
            const diffY = startY - endY;
            
            // Only trigger if horizontal swipe is more significant than vertical
            if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
                if (diffX > 0) {
                    // Swipe left - next month
                    this.changeMonth(1);
                } else {
                    // Swipe right - previous month
                    this.changeMonth(-1);
                }
            }
            
            startX = 0;
            startY = 0;
            isScrolling = false;
        });
    }

    addMobileViewportFix() {
        // Fix for mobile viewport height issues
        const setViewportHeight = () => {
            const vh = window.innerHeight * 0.01;
            document.documentElement.style.setProperty('--vh', `${vh}px`);
        };
        
        setViewportHeight();
        window.addEventListener('resize', setViewportHeight);
        window.addEventListener('orientationchange', setViewportHeight);
    }

    addMobileKeyboardHandling() {
        // Handle mobile keyboard appearance
        const handleKeyboard = () => {
            if (window.visualViewport) {
                const viewport = window.visualViewport;
                const height = viewport.height;
                const screenHeight = window.screen.height;
                
                if (height < screenHeight * 0.75) {
                    // Keyboard is likely open
                    document.body.classList.add('keyboard-open');
                } else {
                    document.body.classList.remove('keyboard-open');
                }
            }
        };
        
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', handleKeyboard);
        }
    }

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('./sw.js')
                .then(registration => {
                    console.log('Service Worker registered successfully');
                })
                .catch(error => {
                    console.log('Service Worker registration failed');
                });
        }
    }

    changeMonth(direction) {
        // Add swipe animation
        this.calendarGridEl.classList.add(direction > 0 ? 'slide-left' : 'slide-right');
        
        // After animation, change month and reset
        setTimeout(() => {
        this.currentDate.setMonth(this.currentDate.getMonth() + direction);
        this.renderCalendar();
            this.calendarGridEl.classList.remove('slide-left', 'slide-right');
        }, 150); // Half of the 300ms transition
    }

    renderCalendar() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        this.currentMonthEl.textContent = this.currentDate.toLocaleDateString('en-US', { 
            month: 'long', 
            year: 'numeric' 
        });

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDate = new Date(firstDay);
        // Adjust for Monday-first week (Sunday = 0, Monday = 1, etc.)
        const dayOfWeek = firstDay.getDay();
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Sunday = -6, Monday = 0, etc.
        startDate.setDate(startDate.getDate() + mondayOffset);

        this.calendarGridEl.innerHTML = '';

        for (let i = 0; i < 42; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            
            const dayEl = this.createDayElement(date, month);
            this.calendarGridEl.appendChild(dayEl);
        }
    }

    createDayElement(date, currentMonth) {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day';
        
        if (date.getMonth() !== currentMonth) {
            dayEl.classList.add('other-month');
        }
        
        if (this.isToday(date)) {
            dayEl.classList.add('today');
        }

        const dateKey = this.getDateKey(date);
        const dayNotes = this.getNotesForDate(date);
        const dayTasks = this.getTasksForDate(date);
        const dayData = this.calendarData[dateKey] || { taskColor: null };
        
        // Create day number at top
        const dayNumber = document.createElement('div');
        dayNumber.className = 'day-number';
        dayNumber.textContent = date.getDate();
        dayEl.appendChild(dayNumber);

        // Separate colored notes from regular tasks
        const coloredNotes = dayNotes.filter(note => note.color && note.showInDay !== false);
        const regularTasks = dayTasks.filter(task => !coloredNotes.some(note => note.color === task.color));
        
        // Create sections for all colored items (notes + tasks)
        const allColoredItems = [...coloredNotes, ...regularTasks];
        
        if (allColoredItems.length > 0) {
            if (allColoredItems.length === 1) {
                // Single color - fill the whole day square
                dayEl.style.backgroundColor = allColoredItems[0].color;
                dayEl.style.borderRadius = '8px';
                
                // Add note text if it's a colored note
                if (allColoredItems[0].title || allColoredItems[0].content) {
                    const noteText = document.createElement('div');
                    noteText.className = 'day-note-item';
                    noteText.textContent = allColoredItems[0].title || allColoredItems[0].content;
                    noteText.style.color = '#000';
                    noteText.style.fontWeight = 'bold';
                    noteText.style.backgroundColor = 'transparent';
                    dayEl.appendChild(noteText);
                }
            } else {
                // Multiple colors - create sections
                const taskContainer = document.createElement('div');
                taskContainer.className = 'task-container';
                taskContainer.style.display = 'flex';
                taskContainer.style.flexDirection = 'column';
                taskContainer.style.flex = '1';
                taskContainer.style.gap = '0';
                
                allColoredItems.forEach((item, index) => {
                    const taskSection = document.createElement('div');
                    taskSection.className = 'task-section';
                    taskSection.style.backgroundColor = item.color;
                    taskSection.style.flex = '1';
                    taskSection.style.width = '100%';
                    taskSection.style.minHeight = '12px';
                    taskSection.style.display = 'flex';
                    taskSection.style.alignItems = 'center';
                    taskSection.style.justifyContent = 'center';
                    
                    // Add text if it's a note
                    if (item.title || item.content) {
                        const noteText = document.createElement('div');
                        noteText.textContent = item.title || item.content;
                        noteText.style.color = '#000';
                        noteText.style.fontWeight = 'bold';
                        noteText.style.fontSize = '0.7rem';
                        taskSection.appendChild(noteText);
                    }
                    
                    if (index === 0) {
                        taskSection.style.borderRadius = '4px 4px 0 0';
                    } else if (index === allColoredItems.length - 1) {
                        taskSection.style.borderRadius = '0 0 4px 4px';
                    } else {
                        taskSection.style.borderRadius = '0';
                    }
                    
                    taskContainer.appendChild(taskSection);
                });
                
                dayEl.appendChild(taskContainer);
            }
        }

        // Create notes section for notes without colors
        const uncoloredNotes = dayNotes.filter(note => !note.color && note.showInDay !== false);
        if (uncoloredNotes.length > 0) {
            const notesSection = document.createElement('div');
            notesSection.className = 'notes-section';
            
            uncoloredNotes.forEach(note => {
                const noteItem = document.createElement('div');
                noteItem.className = 'day-note-item';
                
                // Show only title, or content if no title
                const displayText = note.title || note.content;
                noteItem.textContent = displayText;
                noteItem.title = note.content; // Tooltip for full content
                
                // No color - white text on transparent background
                noteItem.style.backgroundColor = 'transparent';
                noteItem.style.color = '#fff';
                
                notesSection.appendChild(noteItem);
            });
            
            dayEl.appendChild(notesSection);
        }

        // Add click event for entire day - opens notes/tasks menu
        dayEl.addEventListener('click', (e) => {
            e.stopPropagation();
            this.openNoteModal(date);
        });

        return dayEl;
    }

    cycleDayColor(date, dayEl) {
        if (this.tasks.length === 0) {
            alert('Please add some tasks first!');
            return;
        }

        const dateKey = this.getDateKey(date);
        if (!this.calendarData[dateKey]) {
            this.calendarData[dateKey] = { taskColor: null };
        }

        const currentColor = this.calendarData[dateKey].taskColor;
        const currentTaskIndex = this.tasks.findIndex(t => t.color === currentColor);
        
        // Cycle through tasks
        const nextTaskIndex = (currentTaskIndex + 1) % this.tasks.length;
        const nextTask = this.tasks[nextTaskIndex];
        
        // Update the day color
        this.calendarData[dateKey].taskColor = nextTask.color;
        dayEl.style.backgroundColor = nextTask.color;
        dayEl.classList.add('has-task');
        
        // If cycling back to no color (first task), clear the color
        if (nextTaskIndex === 0) {
            this.calendarData[dateKey].taskColor = null;
            dayEl.style.backgroundColor = '';
            dayEl.classList.remove('has-task');
        }
        
        this.saveCalendarData();
    }

    clearDayColor(date) {
        const dateKey = this.getDateKey(date);
        if (this.calendarData[dateKey]) {
            this.calendarData[dateKey].taskColor = null;
            this.saveCalendarData();
            this.renderCalendar();
        }
    }

    // Task management is now integrated with notes

    // Day-Specific Note Management Methods
    showAddNoteForm() {
        console.log('Showing add note form');
        if (this.addNoteForm) {
            this.addNoteForm.style.display = 'block';
        }
        if (this.addNoteToDayBtn) {
            this.addNoteToDayBtn.style.display = 'none';
        }
        if (this.newNoteTitle) {
            this.newNoteTitle.focus();
        }
    }

    hideAddNoteForm() {
        this.addNoteForm.style.display = 'none';
        this.addNoteToDayBtn.style.display = 'block';
        this.clearNoteForm();
    }

    clearNoteForm() {
        this.newNoteTitle.value = '';
        this.newNoteContent.value = '';
        this.newNoteRepeat.value = 'none';
        this.newTaskColor.value = '';
        this.editingNoteId = null;
    }

    saveNewNote() {
        console.log('Saving new note/task');
        if (!this.selectedDate) {
            console.log('No selected date');
            return;
        }
        
        const title = this.newNoteTitle ? this.newNoteTitle.value.trim() : '';
        const content = this.newNoteContent ? this.newNoteContent.value.trim() : '';
        const repeat = this.newNoteRepeat ? this.newNoteRepeat.value : 'none';
        const taskColor = this.newTaskColor ? this.newTaskColor.value : '';
        const showInDay = this.showInDayToggle ? this.showInDayToggle.checked : true;
        
        console.log('Note/task data:', { title, content, repeat, taskColor });
        
        // Make notes optional - allow just colors or just titles
        if (!content && !taskColor && !title) {
            alert('Please enter a title, note content, or select a color');
            return;
        }

        // Check if we're editing an existing note
        if (this.editingNoteId) {
            const dateKey = this.getDateKey(this.selectedDate);
            const note = this.dayNotes[dateKey].find(n => n.id === this.editingNoteId);
            if (note) {
                note.title = title;
                note.content = content;
                note.repeat = repeat;
                note.taskColor = taskColor;
                this.saveDayNotes();
                this.editingNoteId = null;
            }
        } else {
            // Add as new note (if there's title or content)
            if (title || content) {
                const note = {
                    id: Date.now().toString(),
                    title: title,
                    content: content,
                    repeat: repeat,
                    color: taskColor, // Store color with note
                    showInDay: showInDay, // Store individual toggle setting
                    createdAt: new Date().toISOString(),
                    dateKey: this.getDateKey(this.selectedDate)
                };

                this.addNoteToDay(this.selectedDate, note);
            }
        }
        
        // If task color is selected but no content, add as task only
        if (taskColor && !title && !content) {
            const task = {
                id: Date.now().toString() + '_task',
                name: 'Color Task',
                color: taskColor
            };
            
            // Add to tasks list
            this.tasks.push(task);
            this.saveTasks();
            
            // Add task to the day
            const dateKey = this.getDateKey(this.selectedDate);
            if (!this.calendarData[dateKey]) {
                this.calendarData[dateKey] = { tasks: [] };
            }
            if (!this.calendarData[dateKey].tasks) {
                this.calendarData[dateKey].tasks = [];
            }
            this.calendarData[dateKey].tasks.push(task.id);
            this.saveCalendarData();
        }
        
        this.hideAddNoteForm();
        this.renderCalendar(); // Refresh to show the colored day
        this.openNoteModal(this.selectedDate); // Refresh the modal to show the new note
    }

    addNoteToDay(date, note) {
        const dateKey = this.getDateKey(date);
        
        if (!this.dayNotes[dateKey]) {
            this.dayNotes[dateKey] = [];
        }
        
        this.dayNotes[dateKey].push(note);
        
        // If note has repeat, add to other applicable dates
        if (note.repeat !== 'none') {
            this.addRepeatingNote(note);
        }
        
        this.saveDayNotes();
        this.renderCalendar();
    }

    addRepeatingNote(originalNote) {
        const originalDate = new Date(originalNote.createdAt);
        const currentYear = this.currentDate.getFullYear();
        
        // Generate repeating notes for current year and next year
        for (let year = currentYear; year <= currentYear + 1; year++) {
            for (let month = 0; month < 12; month++) {
                for (let day = 1; day <= 31; day++) {
                    const testDate = new Date(year, month, day);
                    
                    if (testDate.getMonth() !== month) continue; // Skip invalid dates
                    
                    // Skip the original date to avoid duplicates
                    if (testDate.getTime() === originalDate.getTime()) continue;
                    
                    let shouldAdd = false;
                    
                    switch (originalNote.repeat) {
                        case 'daily':
                            shouldAdd = true;
                            break;
                        case 'weekly':
                            shouldAdd = testDate.getDay() === originalDate.getDay();
                            break;
                        case 'monthly':
                            shouldAdd = testDate.getDate() === originalDate.getDate();
                            break;
                        case 'yearly':
                            shouldAdd = testDate.getMonth() === originalDate.getMonth() && 
                                       testDate.getDate() === originalDate.getDate();
                            break;
                    }
                    
                    if (shouldAdd) {
                        const dateKey = this.getDateKey(testDate);
                        if (!this.dayNotes[dateKey]) {
                            this.dayNotes[dateKey] = [];
                        }
                        
                        // Check if note already exists for this date
                        const exists = this.dayNotes[dateKey].some(n => 
                            n.title === originalNote.title && 
                            n.content === originalNote.content &&
                            n.repeat === originalNote.repeat &&
                            n.originalId === originalNote.id
                        );
                        
                        if (!exists) {
                            const repeatedNote = {
                                ...originalNote,
                                id: `${originalNote.id}_${dateKey}`,
                                dateKey: dateKey,
                                isRepeated: true,
                                originalId: originalNote.id
                            };
                            this.dayNotes[dateKey].push(repeatedNote);
                        }
                    }
                }
            }
        }
        
        // Save the updated notes
        this.saveDayNotes();
    }

    removeNoteFromDay(date, noteId) {
        const dateKey = this.getDateKey(date);
        if (this.dayNotes[dateKey]) {
            const note = this.dayNotes[dateKey].find(n => n.id === noteId);
            
            // If it's a repeating note, remove from all dates
            if (note && note.repeat !== 'none') {
                Object.keys(this.dayNotes).forEach(key => {
                    this.dayNotes[key] = this.dayNotes[key].filter(n => 
                        n.originalId !== note.originalId && n.id !== noteId
                    );
                });
            } else {
                this.dayNotes[dateKey] = this.dayNotes[dateKey].filter(n => n.id !== noteId);
            }
            
            this.saveDayNotes();
            this.renderCalendar();
            
            // Refresh the modal to show updated notes
            if (this.selectedDate) {
                this.openNoteModal(this.selectedDate);
            }
        }
    }
    
    removeTaskFromDay(date, taskId) {
        // Remove from tasks array
        this.tasks = this.tasks.filter(task => task.id !== taskId);
        this.saveTasks();
        
        // Remove from calendar data
        const dateKey = this.getDateKey(date);
        if (this.calendarData[dateKey] && this.calendarData[dateKey].tasks) {
            this.calendarData[dateKey].tasks = this.calendarData[dateKey].tasks.filter(id => id !== taskId);
            this.saveCalendarData();
        }
        
        this.renderCalendar();
        this.openNoteModal(this.selectedDate);
    }
    
    editTaskColor(date, taskId) {
        // For now, just refresh the modal - could add color picker later
        this.openNoteModal(date);
    }

    editNoteInDay(date, noteId) {
        const dateKey = this.getDateKey(date);
        if (!this.dayNotes[dateKey]) return;
        
        const note = this.dayNotes[dateKey].find(n => n.id === noteId);
        if (!note) return;
        
        // Pre-fill the form with existing note data
        this.newNoteTitle.value = note.title || '';
        this.newNoteContent.value = note.content;
        this.newNoteRepeat.value = note.repeat;
        this.newTaskColor.value = note.taskColor || '';
        
        // Show the form
        this.showAddNoteForm();
        
        // Store the note ID for updating
        this.editingNoteId = noteId;
    }

    openNoteModal(date) {
        this.selectedDate = date;
        this.modalTitle.textContent = 'Day Notes';
        this.modalDate.textContent = date.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        
        const dayNotes = this.getNotesForDate(date);
        const dayTasks = this.getTasksForDate(date);
        this.modalNotes.innerHTML = '';
        
        // Show tasks/colors first
        if (dayTasks.length > 0) {
            dayTasks.forEach(task => {
                const taskEl = document.createElement('div');
                taskEl.className = 'day-note';
                taskEl.style.borderLeftColor = task.color;
                taskEl.innerHTML = `
                    <div class="note-content" data-task-id="${task.id}">
                        <p style="color: ${task.color}; font-weight: bold;">${task.name}</p>
                        <div class="note-repeat">Color Task</div>
                    </div>
                    <button class="note-delete" data-task-id="${task.id}">Delete</button>
                `;
                
                // Add event listeners
                const taskContent = taskEl.querySelector('.note-content');
                const deleteBtn = taskEl.querySelector('.note-delete');
                
                taskContent.addEventListener('click', () => {
                    // Edit task color
                    this.editTaskColor(this.selectedDate, task.id);
                });
                
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.removeTaskFromDay(this.selectedDate, task.id);
                });
                this.modalNotes.appendChild(taskEl);
            });
        }
        
        // Show notes
        if (dayNotes.length > 0) {
            dayNotes.forEach(note => {
                const noteEl = document.createElement('div');
                noteEl.className = 'day-note';
                if (note.color) {
                    noteEl.style.borderLeftColor = note.color;
                }
                noteEl.innerHTML = `
                    <div class="note-content" data-note-id="${note.id}">
                        <p>${note.title || note.content}</p>
                        <div class="note-repeat">${note.repeat === 'none' ? 'No Repeat' : note.repeat}</div>
                    </div>
                    <button class="note-delete" data-note-id="${note.id}">Delete</button>
                `;
                
                // Add event listeners
                const noteContent = noteEl.querySelector('.note-content');
                const deleteBtn = noteEl.querySelector('.note-delete');
                
                noteContent.addEventListener('click', () => {
                    this.editNoteInDay(this.selectedDate, note.id);
                });
                
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.removeNoteFromDay(this.selectedDate, note.id);
                });
                this.modalNotes.appendChild(noteEl);
            });
        }
        
        // Show message if no notes or tasks
        if (dayNotes.length === 0 && dayTasks.length === 0) {
            this.modalNotes.innerHTML = '<p style="color: #ccc;">No notes or tasks for this day. Click "Add Note or Task" to create one.</p>';
        }
        
        this.noteModal.style.display = 'block';
    }

    closeNoteModal() {
        this.noteModal.style.display = 'none';
        this.hideAddNoteForm();
        this.selectedDate = null;
    }

    getNotesForDate(date) {
        const dateKey = this.getDateKey(date);
        return this.dayNotes[dateKey] || [];
    }

    getTasksForDate(date) {
        const dateKey = this.getDateKey(date);
        const dayData = this.calendarData[dateKey];
        if (!dayData || !dayData.tasks) return [];
        
        return dayData.tasks.map(taskId => {
            return this.tasks.find(task => task.id === taskId);
        }).filter(task => task); // Remove any undefined tasks
    }

    processRepeatingNotes() {
        // Process all notes to ensure repeating notes are properly distributed
        Object.keys(this.dayNotes).forEach(dateKey => {
            this.dayNotes[dateKey].forEach(note => {
                if (note.repeat !== 'none' && !note.isRepeated) {
                    this.addRepeatingNote(note);
                }
            });
        });
    }

    getDateKey(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    isToday(date) {
        const today = new Date();
        return date.toDateString() === today.toDateString();
    }

    saveTasks() {
        localStorage.setItem('calendarTasks', JSON.stringify(this.tasks));
    }

    loadTasks() {
        const saved = localStorage.getItem('calendarTasks');
        return saved ? JSON.parse(saved) : [];
    }

    saveDayNotes() {
        localStorage.setItem('calendarDayNotes', JSON.stringify(this.dayNotes));
    }

    loadDayNotes() {
        const saved = localStorage.getItem('calendarDayNotes');
        return saved ? JSON.parse(saved) : {};
    }

    saveCalendarData() {
        localStorage.setItem('calendarData', JSON.stringify(this.calendarData));
    }

    loadCalendarData() {
        const saved = localStorage.getItem('calendarData');
        return saved ? JSON.parse(saved) : {};
    }
}

// Initialize the calendar system when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    try {
        const calendar = new CalendarSystem();
        console.log('Calendar initialized successfully');
    } catch (error) {
        console.error('Error initializing calendar:', error);
    }
});

// Add install prompt for PWA
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    // Show install button
    const installBtn = document.createElement('button');
    installBtn.textContent = 'Install App';
    installBtn.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #667eea;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 25px;
        cursor: pointer;
        z-index: 1000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    
    installBtn.addEventListener('click', () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            deferredPrompt.userChoice.then((choiceResult) => {
                if (choiceResult.outcome === 'accepted') {
                    console.log('User accepted the install prompt');
                }
                deferredPrompt = null;
                installBtn.remove();
            });
        }
    });
    
    document.body.appendChild(installBtn);
    
    // Auto-hide after 10 seconds
    setTimeout(() => {
        if (installBtn.parentNode) {
            installBtn.remove();
        }
    }, 10000);
});