// src/pages/LandingPage.jsx
import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box
} from '@mui/material';
import SideDrawer from '../components/sideDrawer';
// -------------------------------------------------------------------------
// const users = [
//   { _id: '1', name: 'Alice', email: 'alice@example.com' },
//   { _id: '2', name: 'Bob', email: 'bob@example.com' },
// ];

export default function LandingPage() {
  return (
      <Container  maxWidth='md' sx={{ py:10,height:'100vh', bgcolor:"primary.light", flexDirection:'column'}}>
      <AppBar position="fixed">
        <Toolbar>
          <SideDrawer />
          <Typography variant="h6" sx={{ color: 'primary.contrastText'}}>
            All At Home
          </Typography>
        </Toolbar>
      </AppBar>

        <Typography variant="h3" sx={{ my: 4, textAlign: 'center' ,color: 'primary.main'}}>
          p main
        </Typography>
        <Typography variant="h3" sx={{ my: 4, textAlign: 'center' ,color: 'primary.light'}}>
          p light
        </Typography><Typography variant="h3" sx={{ my: 4, textAlign: 'center' ,color: 'primary.contrastText'}}>
         p contrast text
        </Typography><Typography variant="h3" sx={{ my: 4, textAlign: 'center' ,color: 'secondary.main'}}>
          sec main
        </Typography>
        <Typography variant="h3" sx={{ my: 4, textAlign: 'center' ,color: 'secondary.contrastText'}}>
          sec context
        </Typography>
        {/* {users.map((u) => (
          <Box key={u._id} sx={{ mb: 2, fontSize: '1.2rem', color: 'gray' }}>
            {u.name} — {u.email}
          </Box>
        ))} */}
      </Container>
  );
}
