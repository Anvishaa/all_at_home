import { useEffect, useState } from 'react';
import './App.css'
import axios from 'axios';
import { Card, Container, Typography } from '@mui/material';
import LandingPage from './components/landingpage'
import { Routes, Route, BrowserRouter} from 'react-router-dom'
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';
function App() {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    axios.get('http://localhost:5000/api/users')
      .then(res => setUsers(res.data))
      .catch(err => console.error(err));
  }, []);

  return (<div>
    <BrowserRouter>
      <Routes>
        <Route path='/login' element={<Login/>}/>
        <Route path='/signup' element={<Signup/>}/>
        <Route path='/' element={  <LandingPage/>}/>
      </Routes>
  </BrowserRouter>
    </div> 
  );
}

export default App;

