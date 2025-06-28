import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
  Alert,
} from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

function Signup() {
  const [userType, setUserType] = useState('resident');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    flat: '',
    wing: '',
    profession: '',
    userType:'resident'
  });
          const [error, setError] = useState('');
          const [severity, setSeverity] = useState('warning');

  const navigate = useNavigate();

    useEffect(() => {
  if (userType === 'resident') {
    setForm((prev) => ({
      ...prev,
      profession: '',
    }));
  } else {
    setForm((prev) => ({
      ...prev,
      flat: '',
      wing: '',
    }));
  }
}, [userType]);


const handleUserTypeChange = (e) => {
  // clears out flat,wing,profession field 
  const type = e.target.value;
  setUserType(type);
  setForm((prev) => ({
    ...prev,
    userType: type,
    flat: '',
    wing: '',
    profession: ''
  }));
};
const handleChange = (e) => {

  const { name, value } = e.target;
  setForm((prev) => ({
    ...prev,
    [name]: value,
  }));
};

const handleSubmit = async (e) => {
  e.preventDefault();
  const { name, email, phone, password, flat, wing, profession, userType } = form;
  console.log('Submitting form:', form);

  if (!name || !email || !password || !phone ||
      (userType === 'resident' && (!flat || !wing)) ||
      (userType === 'professional' && !profession)) {
    setError('Please fill in all required fields.');
    setSeverity('warning');
    return;
  }

  if (phone.length !== 10) {
    setError('Enter a valid 10-digit phone number.');
    setSeverity('warning');
    return;
  }

const cleanForm = {
  ...form,
  name: form.name.trim(),
  email: form.email.trim(),
  phone: form.phone.trim(),
  password: form.password.trim(),
  // flat: form.flat,
  wing: form.wing.trim(),
  profession: form.profession.trim()
};
  const endpoint = 'http://localhost:5000/api/users/signup';
  console.log('Submitting form:', cleanForm);

    console.log(typeof form.flat, form.flat);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cleanForm),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(`Signup failed: ${data.error}`);
      setSeverity('error');
      console.log('response',data)
      return;
    }

    localStorage.setItem(userType + 'Token', data.token);
    setError('Signup successful!');
    setSeverity('success');
    navigate(`/${userType}/home`);
  } catch (err) {
    setError('Fetch error', err);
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
      Create Account
    </Typography>

    <Box
      sx={{
        width: '100%',
        maxWidth: 500,
        bgcolor: 'primary.main',
        boxShadow: 3,
        borderRadius: 2,
        p: { xs: 3, sm: 4 },
        color: 'secondary.contrastText',
      }}
    >
      <FormControl component="fieldset" sx={{ mb: 2 }}>
        <FormLabel sx={{ color: 'secondary.contrastText' }}>Sign up as</FormLabel>
        <RadioGroup
          row
          value={userType}
          onChange={handleUserTypeChange}


        >
          <FormControlLabel
            value="resident"
            control={
              <Radio
                sx={(theme) => ({
                  color: theme.palette.primary.contrastText,
                  '&.Mui-checked': {
                    color: theme.palette.secondary.contrastText,
                  },
                })}
              />
            }
            label="Resident"
            sx={{ color: 'primary.contrastText' }}
          />
          <FormControlLabel
            value="professional"
            control={
              <Radio
                sx={(theme) => ({
                  color: theme.palette.primary.contrastText,
                  '&.Mui-checked': {
                    color: theme.palette.secondary.contrastText,
                  },
                })}
              />
            }
            label="Working Professional"
            sx={{ color: 'primary.contrastText' }}
          />
        </RadioGroup>
      </FormControl>

      {error && (
        <Alert severity={severity} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <TextField
          label="Name"
          name="name"
          fullWidth
          margin="normal"
          value={form.name}
          onChange={handleChange}
          InputLabelProps={{ sx: { color: 'secondary.contrastText' } }}
          InputProps={{
            sx: {
            color: 'secondary.contrastText',
            '& input:-webkit-autofill': {
             WebkitBoxShadow: '0 0 0 1000px #DDEB9D inset', // Your background color
            WebkitTextFillColor: '#000000', // Your text color
            transition: 'background-color 5000s ease-in-out 0s',
            },
            },}}
        />
        <TextField
          label="Email"
          name="email"
          fullWidth
          margin="normal"
          value={form.email}
          onChange={handleChange}
          InputLabelProps={{ sx: { color: 'secondary.contrastText' } }}
          InputProps={{
            sx: {
            color: 'secondary.contrastText',
            '& input:-webkit-autofill': {
             WebkitBoxShadow: '0 0 0 1000px #DDEB9D inset', // Your background color
            WebkitTextFillColor: '#000000', // Your text color
            transition: 'background-color 5000s ease-in-out 0s',
            },
            },}}
          
        />
        <TextField
          label="Phone"
          name="phone"
          fullWidth
          margin="normal"
          value={form.phone}
          onChange={handleChange}
          InputLabelProps={{ sx: { color: 'secondary.contrastText' } }}
          InputProps={{
            sx: {
            color: 'secondary.contrastText',
            '& input:-webkit-autofill': {
             WebkitBoxShadow: '0 0 0 1000px #DDEB9D inset', // Your background color
            WebkitTextFillColor: '#000000', // Your text color
            transition: 'background-color 5000s ease-in-out 0s',
            },
            },}}
        />

        {userType === 'resident' ? (
          <>
            <TextField
              label="Flat Number"
              name="flat"
              fullWidth
              margin="normal"
              value={form.flat}
              onChange={handleChange}
              InputLabelProps={{ sx: { color: 'secondary.contrastText' } }}
              InputProps={{
            sx: {
            color: 'secondary.contrastText',
            '& input:-webkit-autofill': {
             WebkitBoxShadow: '0 0 0 1000px #DDEB9D inset', // Your background color
            WebkitTextFillColor: '#000000', // Your text color
            transition: 'background-color 5000s ease-in-out 0s',
            },
            },}}
            />
            <TextField
              label="Wing"
              name="wing"
              fullWidth
              margin="normal"
              value={form.wing}
              onChange={handleChange}
              InputLabelProps={{ sx: { color: 'secondary.contrastText' } }}
              InputProps={{
            sx: {
            color: 'secondary.contrastText',
            '& input:-webkit-autofill': {
             WebkitBoxShadow: '0 0 0 1000px #DDEB9D inset', // Your background color
            WebkitTextFillColor: '#000000', // Your text color
            transition: 'background-color 5000s ease-in-out 0s',
            },
            },}}
            />
          </>
        ) : (
          <TextField
            label="Profession"
            name="profession"
            fullWidth
            margin="normal"
            value={form.profession}
            onChange={handleChange}
            InputLabelProps={{ sx: { color: 'secondary.contrastText' } }}
            InputProps={{
            sx: {
            color: 'secondary.contrastText',
            '& input:-webkit-autofill': {
             WebkitBoxShadow: '0 0 0 1000px #DDEB9D inset', // Your background color
            WebkitTextFillColor: '#000000', // Your text color
            transition: 'background-color 5000s ease-in-out 0s',
            },
            },}}
          />
        )}

        <TextField
          label="Password"
          name="password"
          type="password"
          fullWidth
          margin="normal"
          value={form.password}
          onChange={handleChange}
          InputLabelProps={{ sx: { color: 'secondary.contrastText' } }}
          InputProps={{
            sx: {
            color: 'secondary.contrastText',
            '& input:-webkit-autofill': {
             WebkitBoxShadow: '0 0 0 1000px #DDEB9D inset', // Your background color
            WebkitTextFillColor: '#000000', // Your text color
            transition: 'background-color 5000s ease-in-out 0s',
            },
            },}}
        />

        <Button
          type="submit"
          fullWidth
          variant="contained"
          sx={{
            mt: 2,
            backgroundColor: 'primary.light', color:'primary.cotrastText',
            '&:hover': { color:'primary.main',backgroundColor: 'primary.contrastText' },
          }}
        >
          Sign Up
        </Button>
      </form>
    </Box>
  </Box>
);

}

export default Signup;