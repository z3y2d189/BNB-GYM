import { useLocation, useNavigate } from 'react-router-dom';
import { scrollToSection } from '../utils/scroll';

// Returns a function that scrolls to a homepage section.
// If the visitor is on another page, it goes to the homepage first.
export default function useGoToSection() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (id = 'home') => {
    if (pathname === '/') scrollToSection(id);
    else navigate('/', { state: { scrollTo: id } });
  };
}
