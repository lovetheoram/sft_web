import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
<>
<h1 className='bg-red-500 text-white p-4'>hello</h1>
    <App />
    </>
  </StrictMode>,
)
