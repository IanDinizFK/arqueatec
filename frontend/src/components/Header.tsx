import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import CssBaseline from '@mui/material/CssBaseline';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import MenuIcon from '@mui/icons-material/Menu';
import Toolbar from '@mui/material/Toolbar';
import Button from '@mui/material/Button';
import useScrollTrigger from '@mui/material/useScrollTrigger';
import logo from '../assets/logo.png';

const drawerWidth = 240;
const navItems = [
  { label: 'INICIO', path: '/home' },
  { label: 'QUEM SOMOS?', path: '/about' },
  { label: 'TECNOLOGIA EXCLUSIVA', path: '/teste2' },
  { label: 'EQUIPE', path: '/teste3' },
  { label: 'NOS CONTATE', path: '/teste4' },
  ];

interface Props {
  window?: () => Window;
}

export default function Header(props: Props) {
  const { window } = props;
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const location = useLocation();
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 8 });

  const handleDrawerToggle = () => setMobileOpen((prev) => !prev);

  const drawer = (
    <Box onClick={handleDrawerToggle} sx={{ textAlign: 'center' }}>
      <Box sx={{ my: 2 }}>
        <Box
          component={Link}
          to="/home"
          sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
        >
          <Box component="img" src={logo} alt="ArqueaTec logo" sx={{ height: 56 }} />
        </Box>
      </Box>
      <Divider />
      <List>
        {navItems.map((item) => (
          <ListItem key={item.path} disablePadding>
            <ListItemButton
              component={Link}
              to={item.path}
              sx={{
                textAlign: 'center',
                color: location.pathname === item.path ? '#86cbd0' : 'text.primary',
                '&:hover .nav-text': { opacity: 1 },
              }}
            >
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{
                  className: 'nav-text',
                  sx: { opacity: 0.85, transition: 'opacity .2s ease' },
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  const container = window !== undefined ? () => window().document.body : undefined;

  const bg = scrolled ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.68)';

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      <AppBar
        component="nav"
        position="fixed"
        elevation={scrolled ? 6 : 0}
        sx={{
          bgcolor: bg,
          backgroundImage: 'none',
          color: '#86cbd0',
          backdropFilter: 'saturate(160%) blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(0,0,0,0.08)',
          transition: 'background-color .2s ease, box-shadow .2s ease',
        }}
      >
        <Toolbar sx={{ minHeight: 72 }}>
          <Box
            sx={{
              width: '100%',
              px: { xs: 2, sm: 3, md: 6 },
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <IconButton
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2, display: { sm: 'none' } }}
            >
              <MenuIcon />
            </IconButton>

            <Box
              component={Link}
              to="/home"
              sx={{
                flexGrow: 1,
                display: 'flex',
                alignItems: 'center',
                textDecoration: 'none',
                minWidth: 0,
              }}
            >
              <Box component="img" src={logo} alt="ArqueaTec logo" sx={{ height: { xs: 40, sm: 52, md: 60 }, display: 'block' }} />
            </Box>

            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
              {navItems.map((item) => (
                <Button
                  key={item.path}
                  component={Link}
                  to={item.path}
                  sx={{
                    color: location.pathname === item.path ? '#86cbd0' : 'text.primary',
                    fontWeight: location.pathname === item.path ? 700 : 500,
                    // sem opacity no botão
                    '& .nav-text': { opacity: 0.85, transition: 'opacity .2s ease' },
                    '&:hover': { color: '#86cbd0' },
                    '&:hover .nav-text': { opacity: 1 },
                  }}
                >
                  <span className="nav-text">{item.label}</span>
                </Button>
              ))}
            </Box>
          </Box>
        </Toolbar>
      </AppBar>

      <nav>
        <Drawer
          container={container}
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              bgcolor: 'rgba(255,255,255,0.92)',
              color: 'text.primary',
              backdropFilter: 'blur(10px)',
              borderRight: '1px solid rgba(0,0,0,0.06)',
            },
          }}
        >
          {drawer}
        </Drawer>
      </nav>
    </Box>
  );
}
