from flask import Flask, request, jsonify, render_template, session, redirect, url_for
from database import get_connection, initialize_database
import os
import sqlite3

app = Flask(__name__)
app.secret_key = os.urandom(24)

# Initialize database on startup
initialize_database()

# --- Routes for HTML Templates ---

@app.route('/')
def index():
    if 'admin_logged_in' not in session:
        return redirect(url_for('login'))
    return render_template('index.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM ADMIN WHERE Username = ? AND Password = ?", (username, password))
        admin = cursor.fetchone()
        conn.close()
        
        if admin:
            session['admin_logged_in'] = True
            return jsonify({'success': True})
        else:
            return jsonify({'success': False, 'message': 'Invalid credentials'})
            
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.pop('admin_logged_in', None)
    return redirect(url_for('login'))

@app.route('/reports')
def reports():
    if 'admin_logged_in' not in session:
        return redirect(url_for('login'))
    return render_template('reports.html')

@app.route('/api/query', methods=['POST'])
def execute_query():
    if 'admin_logged_in' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'}), 401
        
    data = request.get_json()
    query = data.get('query', '')
    
    if not query.strip():
        return jsonify({'success': False, 'message': 'Empty query'})
        
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(query)
        # Check if the query returned rows (e.g. SELECT)
        if cursor.description:
            columns = [col[0] for col in cursor.description]
            rows = cursor.fetchall()
            results = [dict(row) for row in rows]
            conn.commit()
            return jsonify({
                'success': True,
                'columns': columns,
                'results': results,
                'message': f"Query executed successfully. {len(results)} rows returned."
            })
        else:
            conn.commit()
            affected = cursor.rowcount
            return jsonify({
                'success': True,
                'columns': [],
                'results': [],
                'message': f"Query executed successfully. {affected} rows affected."
            })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        conn.close()

# --- API Routes for CRUD Operations ---

@app.route('/api/students', methods=['GET'])
def get_students():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM STUDENT")
    students = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify(students)

@app.route('/api/students/search', methods=['GET'])
def search_students():
    query = request.args.get('q', '')
    search_type = request.args.get('type', 'name')
    
    conn = get_connection()
    cursor = conn.cursor()
    
    if search_type == 'id':
        cursor.execute("SELECT * FROM STUDENT WHERE Student_ID = ?", (query,))
    elif search_type == 'department':
        cursor.execute("SELECT * FROM STUDENT WHERE Department LIKE ?", ('%' + query + '%',))
    else: # name
        cursor.execute("SELECT * FROM STUDENT WHERE Name LIKE ?", ('%' + query + '%',))
        
    students = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify(students)

@app.route('/api/student', methods=['POST'])
def add_student():
    data = request.get_json()
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute('''
            INSERT INTO STUDENT (Student_ID, Name, Gender, DOB, Department, Phone, Email, Address, Attendance, Marks)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            data['student_id'], data['name'], data['gender'], data['dob'], data['department'],
            data['phone'], data['email'], data['address'], data['attendance'], data['marks']
        ))
        conn.commit()
        return jsonify({'success': True, 'message': 'Student added successfully'})
    except sqlite3.IntegrityError:
        return jsonify({'success': False, 'message': 'Student ID already exists'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        conn.close()

@app.route('/api/student/<int:student_id>', methods=['PUT'])
def update_student(student_id):
    data = request.get_json()
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute('''
            UPDATE STUDENT 
            SET Name=?, Gender=?, DOB=?, Department=?, Phone=?, Email=?, Address=?, Attendance=?, Marks=?
            WHERE Student_ID=?
        ''', (
            data['name'], data['gender'], data['dob'], data['department'],
            data['phone'], data['email'], data['address'], data['attendance'], data['marks'],
            student_id
        ))
        conn.commit()
        return jsonify({'success': True, 'message': 'Student updated successfully'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        conn.close()

@app.route('/api/student/<int:student_id>', methods=['DELETE'])
def delete_student(student_id):
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM STUDENT WHERE Student_ID=?", (student_id,))
        conn.commit()
        return jsonify({'success': True, 'message': 'Student deleted successfully'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        conn.close()

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
