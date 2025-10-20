import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  typography: {
    fontFamily: `Inter, Roboto, "Helvetica Neue", Arial, sans-serif`,
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: {
    borderRadius: 10,
  },
});

export default theme;