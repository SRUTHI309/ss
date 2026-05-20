// Student Database Management System JavaScript Controller

document.addEventListener('DOMContentLoaded', () => {
    // Check which page we are on
    const loginForm = document.getElementById('loginForm');
    const studentsTableBody = document.getElementById('studentsTableBody');
    const studentForm = document.getElementById('studentForm');
    const sqlTextarea = document.getElementById('sqlTextarea');
    const executeQueryBtn = document.getElementById('executeQueryBtn');
    
    // Toast Notification System
    window.showToast = function(message, type = 'info') {
        let container = document.getElementById('toastContainer');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toastContainer';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-message">${message}</span>
        `;
        
        container.appendChild(toast);
        
        // Remove toast after 4 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-20px)';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 4000);
    };

    // --- Admin Login Page Logic ---
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const usernameInput = document.getElementById('username');
            const passwordInput = document.getElementById('password');
            const loginError = document.getElementById('loginError');
            
            loginError.style.display = 'none';
            
            try {
                const response = await fetch('/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        username: usernameInput.value,
                        password: passwordInput.value
                    })
                });
                
                const result = await response.json();
                if (result.success) {
                    window.location.href = '/';
                } else {
                    loginError.textContent = result.message || 'Invalid username or password.';
                    loginError.style.display = 'block';
                    showToast(result.message || 'Login failed', 'error');
                }
            } catch (err) {
                console.error('Error during login:', err);
                loginError.textContent = 'A connection error occurred. Please try again.';
                loginError.style.display = 'block';
            }
        });
    }

    // --- Dashboard & CRUD Logic ---
    let allStudents = [];
    
    // Open/Close Modal
    const studentModal = document.getElementById('studentModal');
    const openAddModalBtn = document.getElementById('openAddModalBtn');
    const closeFormBtn = document.getElementById('closeFormBtn');
    const modalTitle = document.getElementById('modalTitle');
    const modalSubmitBtn = document.getElementById('modalSubmitBtn');
    const isEditInput = document.getElementById('isEdit');
    
    if (studentModal) {
        openAddModalBtn.addEventListener('click', () => {
            modalTitle.textContent = 'Add New Student';
            modalSubmitBtn.textContent = 'Add Student';
            isEditInput.value = 'false';
            studentForm.reset();
            document.getElementById('student_id').disabled = false;
            studentModal.classList.add('active');
        });

        const closeModal = () => {
            studentModal.classList.remove('active');
        };

        closeFormBtn.addEventListener('click', closeModal);
        document.getElementById('cancelFormBtn').addEventListener('click', closeModal);
        
        // Close modal when clicking outside contents
        studentModal.addEventListener('click', (e) => {
            if (e.target === studentModal) closeModal();
        });
    }

    // Calculate Grade Based on Marks
    function getGrade(marks) {
        if (marks >= 90) return { letter: 'A', class: 'grade-a' };
        if (marks >= 80) return { letter: 'B', class: 'grade-b' };
        if (marks >= 70) return { letter: 'C', class: 'grade-c' };
        if (marks >= 60) return { letter: 'D', class: 'grade-d' };
        return { letter: 'F', class: 'grade-f' };
    }

    // Calculate Dashboard Stats
    function updateDashboardStats(students) {
        const totalCount = students.length;
        document.getElementById('statTotalStudents').textContent = totalCount;
        
        if (totalCount === 0) {
            document.getElementById('statAvgMarks').textContent = '0.0';
            document.getElementById('statAvgAttendance').textContent = '0.0%';
            document.getElementById('statPassRate').textContent = '0%';
            return;
        }

        const totalMarks = students.reduce((sum, s) => sum + (s.Marks || 0), 0);
        const totalAttendance = students.reduce((sum, s) => sum + (s.Attendance || 0), 0);
        const passingCount = students.filter(s => (s.Marks || 0) >= 60).length;

        const avgMarks = (totalMarks / totalCount).toFixed(1);
        const avgAttendance = (totalAttendance / totalCount).toFixed(1);
        const passRate = Math.round((passingCount / totalCount) * 100);

        document.getElementById('statAvgMarks').textContent = avgMarks;
        document.getElementById('statAvgAttendance').textContent = `${avgAttendance}%`;
        document.getElementById('statPassRate').textContent = `${passRate}%`;
    }

    // Render Student Table
    function renderStudentsTable(students) {
        if (!studentsTableBody) return;
        studentsTableBody.innerHTML = '';
        
        if (students.length === 0) {
            studentsTableBody.innerHTML = `
                <tr>
                    <td colspan="9">
                        <div class="empty-state">
                            <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                            <h3>No Students Found</h3>
                            <p>Try searching for something else or add a new student record.</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        students.forEach(student => {
            const tr = document.createElement('tr');
            const gradeInfo = getGrade(student.Marks);
            const genderBadgeClass = `badge-${student.Gender.toLowerCase()}`;
            const attendanceClass = student.Attendance < 75 ? 'attendance-warning' : 'attendance-good';
            
            tr.innerHTML = `
                <td><strong>#${student.Student_ID}</strong></td>
                <td>${escapeHtml(student.Name)}</td>
                <td><span class="badge ${genderBadgeClass}">${student.Gender}</span></td>
                <td>${student.DOB}</td>
                <td>${escapeHtml(student.Department)}</td>
                <td>${escapeHtml(student.Phone)}</td>
                <td>${escapeHtml(student.Email)}</td>
                <td class="${attendanceClass}">${student.Attendance}%</td>
                <td>
                    <span style="font-weight: 600;">${student.Marks}</span>
                    <span class="grade-badge ${gradeInfo.class}">${gradeInfo.letter}</span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon edit" onclick="editStudent(${student.Student_ID})" title="Edit Details">
                            <svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
                        </button>
                        <button class="btn-icon delete" onclick="deleteStudent(${student.Student_ID})" title="Delete Record">
                            <svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
                        </button>
                    </div>
                </td>
            `;
            studentsTableBody.appendChild(tr);
        });
    }

    // Escape HTML helper
    function escapeHtml(text) {
        if (!text) return '';
        return text
            .toString()
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Load All Students
    async function loadStudents() {
        if (!studentsTableBody) return;
        try {
            const response = await fetch('/api/students');
            const data = await response.json();
            allStudents = data;
            renderStudentsTable(data);
            updateDashboardStats(data);
        } catch (err) {
            console.error('Failed to load students', err);
            showToast('Failed to load student records', 'error');
        }
    }

    // Handle Form Submit (Add / Edit)
    if (studentForm) {
        studentForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const studentId = document.getElementById('student_id').value;
            const isEdit = isEditInput.value === 'true';
            
            const payload = {
                student_id: parseInt(studentId),
                name: document.getElementById('name').value,
                gender: document.getElementById('gender').value,
                dob: document.getElementById('dob').value,
                department: document.getElementById('department').value,
                phone: document.getElementById('phone').value,
                email: document.getElementById('email').value,
                address: document.getElementById('address').value,
                attendance: parseFloat(document.getElementById('attendance').value),
                marks: parseInt(document.getElementById('marks').value)
            };
            
            const url = isEdit ? `/api/student/${studentId}` : '/api/student';
            const method = isEdit ? 'PUT' : 'POST';
            
            try {
                const response = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });
                
                const result = await response.json();
                if (result.success) {
                    showToast(result.message, 'success');
                    studentModal.classList.remove('active');
                    loadStudents();
                } else {
                    showToast(result.message, 'error');
                }
            } catch (err) {
                console.error('Failed to save student', err);
                showToast('A connection error occurred while saving.', 'error');
            }
        });
    }

    // Edit student helper function (registered globally)
    window.editStudent = function(studentId) {
        const student = allStudents.find(s => s.Student_ID === studentId);
        if (!student) return;
        
        modalTitle.textContent = 'Edit Student Details';
        modalSubmitBtn.textContent = 'Save Changes';
        isEditInput.value = 'true';
        
        document.getElementById('student_id').value = student.Student_ID;
        document.getElementById('student_id').disabled = true; // Primary Key should not change
        document.getElementById('name').value = student.Name;
        document.getElementById('gender').value = student.Gender;
        document.getElementById('dob').value = student.DOB;
        document.getElementById('department').value = student.Department;
        document.getElementById('phone').value = student.Phone;
        document.getElementById('email').value = student.Email;
        document.getElementById('address').value = student.Address;
        document.getElementById('attendance').value = student.Attendance;
        document.getElementById('marks').value = student.Marks;
        
        studentModal.classList.add('active');
    };

    // Delete student helper function (registered globally)
    window.deleteStudent = async function(studentId) {
        if (!confirm(`Are you sure you want to delete Student ID #${studentId}? This action is permanent.`)) {
            return;
        }
        
        try {
            const response = await fetch(`/api/student/${studentId}`, {
                method: 'DELETE'
            });
            const result = await response.json();
            if (result.success) {
                showToast(result.message, 'success');
                loadStudents();
            } else {
                showToast(result.message, 'error');
            }
        } catch (err) {
            console.error('Failed to delete student', err);
            showToast('A connection error occurred while deleting.', 'error');
        }
    };

    // Search Operations
    const searchInput = document.getElementById('searchInput');
    const searchType = document.getElementById('searchType');
    
    if (searchInput) {
        let debounceTimer;
        searchInput.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(async () => {
                const query = searchInput.value.trim();
                const type = searchType.value;
                
                if (query === '') {
                    loadStudents();
                    return;
                }
                
                try {
                    const response = await fetch(`/api/students/search?q=${encodeURIComponent(query)}&type=${type}`);
                    const data = await response.json();
                    renderStudentsTable(data);
                } catch (err) {
                    console.error('Search failed', err);
                    showToast('Failed to perform search', 'error');
                }
            }, 300);
        });
    }

    // --- Reports / SQL Console Page Logic ---
    const presetChips = document.querySelectorAll('.query-chip');
    const consoleOutput = document.getElementById('consoleOutput');
    const consoleStatus = document.getElementById('consoleStatus');
    
    if (executeQueryBtn) {
        // Handle Preset Query Clicking
        presetChips.forEach(chip => {
            chip.addEventListener('click', () => {
                presetChips.forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                
                const sql = chip.getAttribute('data-sql');
                sqlTextarea.value = sql;
            });
        });
        
        // Execute SQL Query
        executeQueryBtn.addEventListener('click', async () => {
            const query = sqlTextarea.value.trim();
            if (!query) {
                showToast('Please type or select a SQL query first.', 'warning');
                return;
            }
            
            consoleStatus.textContent = 'Running query...';
            consoleOutput.innerHTML = '';
            
            try {
                const response = await fetch('/api/query', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ query: query })
                });
                
                const result = await response.json();
                
                if (result.success) {
                    consoleStatus.textContent = result.message;
                    showToast('Query executed successfully', 'success');
                    
                    if (result.columns.length > 0) {
                        // Render result table
                        let tableHtml = `
                            <div class="table-responsive">
                                <table>
                                    <thead>
                                        <tr>
                                            ${result.columns.map(col => `<th>${escapeHtml(col)}</th>`).join('')}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${result.results.map(row => `
                                            <tr>
                                                ${result.columns.map(col => `<td>${row[col] === null ? '<span class="text-muted">NULL</span>' : escapeHtml(row[col])}</td>`).join('')}
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        `;
                        consoleOutput.innerHTML = tableHtml;
                    } else {
                        consoleOutput.innerHTML = `
                            <div class="empty-state">
                                <svg viewBox="0 0 24 24" style="fill: var(--success); opacity: 0.8;"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                                <h3 style="color: var(--success);">Success</h3>
                                <p>${escapeHtml(result.message)}</p>
                            </div>
                        `;
                    }
                } else {
                    consoleStatus.textContent = 'Error executing query';
                    showToast('Query failed', 'error');
                    consoleOutput.innerHTML = `
                        <div class="error-msg">
                            <strong>SQL Error:</strong><br>
                            ${escapeHtml(result.message)}
                        </div>
                    `;
                }
            } catch (err) {
                console.error('SQL query execution failed', err);
                consoleStatus.textContent = 'Connection error';
                showToast('Failed to run query', 'error');
            }
        });
    }

    // Toggle Mobile Sidebar
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('active');
        });
        
        // Close sidebar if clicking outside on mobile
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 && !sidebar.contains(e.target) && e.target !== menuToggle) {
                sidebar.classList.remove('active');
            }
        });
    }

    // Run startup processes
    loadStudents();
});
