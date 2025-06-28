import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// import './index.css'
import App from './App.jsx'
import { createTheme, ThemeProvider} from '@mui/material'

const theme = createTheme({
  palette:{
    primary:{
      main: "#DDEB9D",
      light: "#FAF6E9",
      contrastText:"#1F4529"

    },
    secondary:{
      main:"#A0C878",
      contrastText:"#22177A"
    },
    success:{
      main:"#31511E",
      // dark:"#"
    },
    error:{
      main:"#D91656",
      // dark:"#"
    },
    // success:{
    //   main:"#009990",
    //   // dark:"#"
    // }
  },
  typography:{
    fontFamily:[
      'Roboto'
    ]
  },
  })


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
    <App />
    </ThemeProvider>
  </StrictMode>,
)
