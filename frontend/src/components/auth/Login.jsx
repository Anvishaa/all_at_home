import { useContext, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
// import './../../index.css';
import Error from './Error';
// import { AuthContext } from '../../context/AuthContext';
 import { Box, Typography, TextField, Button, Paper,FormControl,  RadioGroup,  FormControlLabel,  Radio} from '@mui/material';

function Login() {
//   const { dispatch } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [severity, setSeverity] = useState('error');
  const [loged, setLoged] = useState(false);
    const [userType, setuserType] = useState('resident');

  const handleLogin = async (e) => {
  e.preventDefault();
  if (!email || !password) {
    setError('Please fill in all fields!');
    setSeverity('warning');
    return;
  }
  try {
    const response = await fetch('http://localhost:5000/api/users/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password, userType })
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.error || 'Something went wrong');
      setSeverity('error');
      return;
    }

    // Save token and user data by userType
    localStorage.setItem(userType + 'User', JSON.stringify(data.user));
    localStorage.setItem(userType + 'Token', data.token);

    setError('Login Successful!');
    setSeverity('success');
    setLoged(true);
    navigate(`/${userType}/home`);
  } catch (error) {
    setError(`Login failed: ${error.message}`);
    setSeverity('error');
  }
};


  return (
       <Box
      sx={{
        backgroundColor: 'primary.light',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
      }}
    >
     <Typography
      variant="h3"
      fontWeight="bold"
      textAlign="center"
      mb={4}
      mt={-6}
      color="secondary.contrastText"
    >
      Welcome to All At Home !
    </Typography>

      {/* <Typography variant="h3" fontWeight="extrabold" textAlign="center" mb={4} mt={-1} color="primary.dark">
        All At Home
      </Typography> */}

      {!loged ? (
        <Paper
          elevation={3}
          sx={{
            width: '100%',
            maxWidth: 400,
            backgroundColor: 'primary.main',
            borderRadius: 2,
            p: { xs: 3, sm: 4 },
          }}
        >
          <Typography variant="h5" fontWeight={600} textAlign="center" mb={3} color="primary.contrastText">
            Sign in to your account
          </Typography>

          <Box component="form" onSubmit={handleLogin} sx={{ display: 'flex', flexDirection: 'column', gap: 2, color:"secondary.contrastText" }}>
            <Error error={error} severity={severity} setError={setError} />

            <TextField
              type="email"
              label="Your email"
              variant="outlined"
              fullWidth
              onChange={(e) => setEmail(e.target.value)}
              InputLabelProps={{ sx: { color: 'secondary.contrastText' } }}
            />

            <TextField
              type="password"
              label="Password"
              variant="outlined"
              fullWidth
              onChange={(e) => setPassword(e.target.value)}
              InputLabelProps={{ sx: { color: 'secondary.contrastText' } }}
            />
            <FormControl >
                <Typography sx={{ color: 'secondary.contrastText', mb:1 }}>
                    Login as ?
            </Typography>
                <RadioGroup
                row
                aria-label="userType"
                name="userType"
                value={userType}
                onChange={(e) => setuserType(e.target.value)}
                >
                    <FormControlLabel value="resident" control={<Radio
                        sx={(theme)=>({
                        color: theme.palette.primary.contrastText,
                        '&.Mui-checked': {
                        color: theme.palette.secondary.contrastText,
                        // bgcolor:'secondary.contrastText' //  selected color
                        },
                        })} />} label="Resident"
                        sx={{color:'primary.contrastText'}}
                    />

                    <FormControlLabel value="working" control={<Radio 
                        sx={(theme)=>({
                        color: theme.palette.primary.contrastText,
                        '&.Mui-checked': {
                        color: theme.palette.secondary.contrastText,
                        // bgcolor:'secondary.contrastText' //  selected color
                        },
                            })}
                    />} label="Working Professional"
                    sx={{
                    color: 'primary.contrastText',}}
                     />
                </RadioGroup>
            </FormControl>

            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{
                backgroundColor: '#85A947',
                '&:hover': { backgroundColor: '#6c8c3b' },
              }}
            >
              Sign in
            </Button>

            <Typography variant="body2" textAlign="center" mt={2} color="#3A3960">
              Don’t have an account yet?{' '}
              <Link to="/resident/signup" style={{ color: '#85A947', textDecoration: 'underline' }}>
                Sign up
              </Link>
            </Typography>
          </Box>
        </Paper>
      ) : (
        <Button
          variant="contained"
          sx={{
            backgroundColor: '#85A947',
            color: '#ffffff',
            '&:hover': { backgroundColor: '#6c8c3b' },
          }}
          component={Link}
          to="/resident/home"
        >
          Home
        </Button>
      )}
    </Box>
  );
}

export default Login;