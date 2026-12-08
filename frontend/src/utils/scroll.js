// Smoothly scroll to a section of the homepage ("home" means the top of the page).
export function scrollToSection(id = 'home') {
  if (id === 'home') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
