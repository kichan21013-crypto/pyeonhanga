// NAGACHI local functional icons: consistent rounded shapes, no external dependency.
// Decorative; every invoking button/link keeps its own accessible label.
const paths=Object.freeze({
 home:'<path d="M3.5 10.5 12 3l8.5 7.5V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.4"/><path d="m15.1 15.1 5.1 5.1"/>',
 people:'<circle cx="8.5" cy="7" r="3"/><path d="M2.5 20v-2.5c0-3 2.7-5.5 6-5.5s6 2.5 6 5.5V20"/><circle cx="17.3" cy="8.5" r="2.5"/><path d="M16.8 13.2c2.7.4 4.7 2.6 4.7 5.3V20"/>',
 calendar:'<rect x="3" y="5.5" width="18" height="16" rx="3"/><path d="M7.5 3v5M16.5 3v5M3 10h18m-13 5 2.7 2.7 5-5"/>',
 board:'<path d="M4 4h16a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 18H10l-5.5 3v-3H4a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 4Z"/><path d="M7 9h10M7 13h7"/>',
 heart:'<path d="M12 21 4.4 13.4C-1 8 5.8 1 11 6.2l1 1 1-1c5.2-5.2 12 1.8 6.6 7.2Z"/>',
 bell:'<path d="M5.5 10a6.5 6.5 0 0 1 13 0c0 3.6 1.2 5 2.4 6.5H3.1C4.3 15 5.5 13.6 5.5 10Z"/><path d="M10 20h4"/>',
 account:'<circle cx="12" cy="7.5" r="3.5"/><path d="M4.5 21v-2.5a7.5 7.5 0 0 1 15 0V21"/>',
 forward:'<path d="m9 5 7 7-7 7"/>'
});
export function productIcon(name){
  if(!Object.hasOwn(paths,name))throw new Error('Unknown product icon');
  return '<svg class="n55-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
}
