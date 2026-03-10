import { useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import './App.css'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const STORAGE_KEY = 'students-table-data-v1'

const INITIAL_STUDENTS = [
  {
    id: 1,
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    age: 20,
    gender: 'male',
  },
  {
    id: 2,
    name: 'Priya Verma',
    email: 'priya.verma@example.com',
    age: 21,
    gender: 'female',
  },
  {
    id: 3,
    name: 'Rohan Gupta',
    email: 'rohan.gupta@example.com',
    age: 19,
    gender: 'male',
  },
]

function App() {
  const [students, setStudents] = useState([])
  const [form, setForm] = useState({ name: '', email: '', age: '', gender: '' })
  const [errors, setErrors] = useState({})
  const [searchTerm, setSearchTerm] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [sortBy, setSortBy] = useState('newest')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      const stored = window.localStorage.getItem(STORAGE_KEY)
      const parsed = stored ? JSON.parse(stored) : null
      const normalizedStored = Array.isArray(parsed)
        ? parsed.map((student) => ({
            ...student,
            gender:
              student.gender === 'male' || student.gender === 'female'
                ? student.gender
                : 'male',
          }))
        : null
      setStudents(
        Array.isArray(normalizedStored) && normalizedStored.length > 0
          ? normalizedStored
          : INITIAL_STUDENTS,
      )
      setIsLoading(false)
    }, 800)

    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!isLoading) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(students))
    }
  }, [students, isLoading])

  useEffect(() => {
    if (!notice) {
      return undefined
    }
    const timer = setTimeout(() => setNotice(null), 2200)
    return () => clearTimeout(timer)
  }, [notice])

  const visibleStudents = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    const filtered = query
      ? students.filter((student) => {
          return (
            student.name.toLowerCase().includes(query) ||
            student.email.toLowerCase().includes(query) ||
            student.gender.toLowerCase().includes(query) ||
            String(student.age).includes(query)
          )
        })
      : [...students]

    if (sortBy === 'name-asc') {
      return filtered.sort((a, b) => a.name.localeCompare(b.name))
    }
    if (sortBy === 'name-desc') {
      return filtered.sort((a, b) => b.name.localeCompare(a.name))
    }
    if (sortBy === 'age-asc') {
      return filtered.sort((a, b) => a.age - b.age)
    }
    if (sortBy === 'age-desc') {
      return filtered.sort((a, b) => b.age - a.age)
    }
    return filtered.sort((a, b) => b.id - a.id)
  }, [students, searchTerm, sortBy])

  const stats = useMemo(() => {
    if (students.length === 0) {
      return { total: 0, averageAge: 0, male: 0, female: 0 }
    }
    const totalAge = students.reduce((sum, student) => sum + student.age, 0)
    const male = students.filter((student) => student.gender === 'male').length
    const female = students.filter((student) => student.gender === 'female').length
    return {
      total: students.length,
      averageAge: (totalAge / students.length).toFixed(1),
      male,
      female,
    }
  }, [students])

  const validateForm = () => {
    const nextErrors = {}
    const trimmedName = form.name.trim()
    const trimmedEmail = form.email.trim()
    const trimmedAge = form.age.toString().trim()
    const numericAge = Number(trimmedAge)

    if (!trimmedName) {
      nextErrors.name = 'Name is required.'
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email is required.'
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.'
    }

    if (!trimmedAge) {
      nextErrors.age = 'Age is required.'
    } else if (!Number.isInteger(numericAge) || numericAge <= 0) {
      nextErrors.age = 'Please enter a valid age.'
    }

    if (!form.gender) {
      nextErrors.gender = 'Gender is required.'
    } else if (!['male', 'female'].includes(form.gender)) {
      nextErrors.gender = 'Please select a valid gender.'
    }

    return nextErrors
  }

  const clearForm = () => {
    setForm({ name: '', email: '', age: '', gender: '' })
    setErrors({})
    setEditingId(null)
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateForm()

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setNotice({ type: 'error', message: 'Please fix the form errors.' })
      return
    }

    setIsSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 500))

    const normalizedStudent = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      age: Number(form.age),
      gender: form.gender,
    }

    if (editingId) {
      setStudents((prev) =>
        prev.map((student) =>
          student.id === editingId
            ? { ...student, ...normalizedStudent }
            : student,
        ),
      )
    } else {
      setStudents((prev) => {
        const nextId =
          prev.length === 0 ? 1 : Math.max(...prev.map((item) => item.id)) + 1
        return [...prev, { id: nextId, ...normalizedStudent }]
      })
    }

    clearForm()
    setIsSaving(false)
    setNotice({
      type: 'success',
      message: editingId ? 'Student updated.' : 'Student added.',
    })
  }

  const handleEdit = (student) => {
    setEditingId(student.id)
    setForm({
      name: student.name,
      email: student.email,
      age: String(student.age),
      gender: student.gender || '',
    })
    setErrors({})
  }

  const confirmDelete = async () => {
    if (!pendingDelete) {
      return
    }
    setIsSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 400))
    setStudents((prev) => prev.filter((student) => student.id !== pendingDelete.id))

    if (editingId === pendingDelete.id) {
      clearForm()
    }

    setIsSaving(false)
    setPendingDelete(null)
    setNotice({ type: 'success', message: 'Student deleted.' })
  }

  const handleResetData = () => {
    setStudents(INITIAL_STUDENTS)
    clearForm()
    setSearchTerm('')
    setSortBy('newest')
    setNotice({ type: 'success', message: 'Demo data restored.' })
  }

  const downloadExcel = (mode) => {
    const rows = mode === 'filtered' ? visibleStudents : students
    if (rows.length === 0) {
      window.alert('No student rows available for download.')
      return
    }

    const exportRows = rows.map((student) => ({
      Name: student.name,
      Email: student.email,
      Age: student.age,
      Gender: student.gender === 'female' ? 'Female' : 'Male',
    }))

    const worksheet = XLSX.utils.json_to_sheet(exportRows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Students')

    const suffix = mode === 'filtered' ? 'filtered' : 'all'
    const date = new Date().toISOString().slice(0, 10)
    XLSX.writeFile(workbook, `students-${suffix}-${date}.xlsx`)
  }

  return (
    <main className="page">
      <section className="card">
        <div className="heading-row">
          <h1>
            Student<span>Sphere</span>
          </h1>
        </div>

        {notice && (
          <div className={`notice ${notice.type}`}>
            {notice.message}
          </div>
        )}

        <div className="stats-row">
          <div className="stat-box">
            <span>Total Students</span>
            <strong>{stats.total}</strong>
          </div>
          <div className="stat-box">
            <span>Average Age</span>
            <strong>{stats.averageAge}</strong>
          </div>
          <div className="stat-box">
            <span>Male Students</span>
            <strong>{stats.male}</strong>
          </div>
          <div className="stat-box">
            <span>Female Students</span>
            <strong>{stats.female}</strong>
          </div>
        </div>

        <form className="student-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              Name
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter student name"
              />
              {errors.name && <span className="error">{errors.name}</span>}
            </label>

            <label>
              Email
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter student email"
              />
              {errors.email && <span className="error">{errors.email}</span>}
            </label>

            <label>
              Age
              <input
                type="number"
                name="age"
                value={form.age}
                onChange={handleChange}
                placeholder="Enter age"
                min="1"
              />
              {errors.age && <span className="error">{errors.age}</span>}
            </label>

            <label>
              Gender
              <select name="gender" value={form.gender} onChange={handleChange}>
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
              {errors.gender && <span className="error">{errors.gender}</span>}
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" disabled={isSaving || isLoading}>
              {isSaving
                ? 'Saving...'
                : editingId
                  ? 'Update Student'
                  : 'Add Student'}
            </button>
            {editingId && (
              <button
                type="button"
                className="secondary"
                onClick={clearForm}
                disabled={isSaving || isLoading}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        <div className="toolbar">
          <div className="filter-group">
            <input
              type="text"
              placeholder="Search by name, email, gender, or age"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="newest">Sort: Newest</option>
              <option value="name-asc">Sort: Name A-Z</option>
              <option value="name-desc">Sort: Name Z-A</option>
              <option value="age-asc">Sort: Age Low-High</option>
              <option value="age-desc">Sort: Age High-Low</option>
            </select>
          </div>
          <div className="toolbar-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => downloadExcel('filtered')}
              disabled={isLoading}
            >
              Download Filtered
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => downloadExcel('all')}
              disabled={isLoading}
            >
              Download All
            </button>
            <button
              type="button"
              className="secondary"
              onClick={handleResetData}
              disabled={isSaving || isLoading}
            >
              Reset Data
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="loading">Loading students...</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Gender</th>
                  <th>Age</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleStudents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="empty">
                      No students found.
                    </td>
                  </tr>
                ) : (
                  visibleStudents.map((student) => (
                    <tr key={student.id}>
                      <td>{student.name}</td>
                      <td>{student.email}</td>
                      <td>{student.gender === 'female' ? 'Female' : 'Male'}</td>
                      <td>
                        {student.age}
                        <span className="age-tag">
                          {student.age >= 18 ? 'Adult' : 'Minor'}
                        </span>
                      </td>
                      <td className="actions">
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => handleEdit(student)}
                          disabled={isSaving}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => setPendingDelete(student)}
                          disabled={isSaving}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {pendingDelete && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Delete student?</h3>
            <p>
              This will remove <strong>{pendingDelete.name}</strong> from the table.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setPendingDelete(null)}
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger"
                onClick={confirmDelete}
                disabled={isSaving}
              >
                {isSaving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default App
