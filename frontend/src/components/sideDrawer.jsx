// src/components/SideDrawer.jsx
import React, { useState } from 'react';
import {
  Box,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';

export default function SideDrawer() {
  const [open, setOpen] = useState(false);

  const toggleDrawer = (isOpen) => () => setOpen(isOpen);

  const menuItems = ['About Us', 'Contact'];

  return (
    <>
      <IconButton
        onClick={toggleDrawer(true)}
        sx={{ color: 'primary.contrastText', mr: 5 }}
      >
        <MenuIcon />
      </IconButton>

      <Drawer anchor="left" open={open} onClose={toggleDrawer(false)} PaperProps={{
    sx: { bgcolor: 'primary.main', color: 'primary' }, // background & text color
  }}>
        <Box
          sx={{ color: "primary.contrastText",width: 250 }}
          role="presentation"
          onClick={toggleDrawer(false)}
          onKeyDown={toggleDrawer(false)}
        >
          <List>
            {menuItems.map((text) => (
              <ListItem 
              key={text} disablePadding>
                <ListItemButton PaperProps={{sx:{'& :hover':{bgcolor:'primary.dark', color:'primary.main'}},}}>
                  <ListItemText primary={text} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Box>
      </Drawer>
    </>
  );
}

