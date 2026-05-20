import sqlite3
import os

DB_FILE = 'student.db'

def get_connection():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def initialize_database():
    conn = get_connection()
    cursor = conn.cursor()
    
    # Create STUDENT table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS STUDENT (
        Student_ID INTEGER PRIMARY KEY,
        Name VARCHAR(50),
        Gender VARCHAR(10),
        DOB DATE,
        Department VARCHAR(50),
        Phone VARCHAR(15),
        Email VARCHAR(100),
        Address VARCHAR(200),
        Attendance FLOAT,
        Marks INTEGER
    );
    ''')

    # Create ADMIN table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS ADMIN (
        Admin_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        Username VARCHAR(50) UNIQUE,
        Password VARCHAR(100)
    );
    ''')

    # Insert default admin if not exists
    cursor.execute('SELECT COUNT(*) FROM ADMIN WHERE Username = ?', ('admin',))
    if cursor.fetchone()[0] == 0:
        cursor.execute("INSERT INTO ADMIN (Username, Password) VALUES ('admin', 'admin123')")

    # Insert sample students if empty
    cursor.execute('SELECT COUNT(*) FROM STUDENT')
    if cursor.fetchone()[0] == 0:
        sample_students = [
            (101, 'Rahul Sharma', 'Male', '2004-05-12', 'Computer Science', '9876543210', 'rahul@gmail.com', 'Hyderabad', 92.5, 85),
            (102, 'Priya Patel', 'Female', '2003-08-22', 'Information Technology', '9876543211', 'priya@gmail.com', 'Mumbai', 88.0, 92),
            (103, 'Amit Verma', 'Male', '2004-11-05', 'Electronics', '9876543212', 'amit@gmail.com', 'Delhi', 74.5, 68),
            (104, 'Sneha Reddy', 'Female', '2005-01-19', 'Computer Science', '9876543213', 'sneha@gmail.com', 'Bangalore', 95.0, 95),
            (105, 'Vikram Singh', 'Male', '2003-04-30', 'Mechanical', '9876543214', 'vikram@gmail.com', 'Chennai', 81.0, 75)
        ]
        cursor.executemany('''
            INSERT INTO STUDENT (Student_ID, Name, Gender, DOB, Department, Phone, Email, Address, Attendance, Marks)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', sample_students)

    conn.commit()
    conn.close()
    print("Database initialized successfully with sample data.")

if __name__ == '__main__':
    initialize_database()
