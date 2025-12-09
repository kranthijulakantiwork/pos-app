# Accessibility Documentation

This POS system is built to meet WCAG 2.1 Level AA compliance standards.

## Key Features

### Keyboard Navigation
- **Tab**: Navigate through interactive elements
- **F**: Focus on search input
- **M**: Switch to menu view
- **O**: Switch to orders view
- **C**: View cart (mobile)
- **Shift+C**: Clear cart
- **Enter**: Checkout when cart is open
- **Esc**: Close modals and dialogs
- **?**: Show keyboard shortcuts help

### Screen Reader Support
- Semantic HTML with proper landmarks (header, main, aside, nav)
- ARIA labels for all interactive elements
- Live regions for dynamic content updates
- Status announcements for cart actions
- Descriptive button labels and form controls

### Visual Accessibility
- Color contrast ratios meet WCAG AA standards (4.5:1 for normal text, 3:1 for large text)
- Focus indicators visible on all interactive elements
- Text can be resized up to 200% without loss of functionality
- High contrast mode support
- Icons paired with text labels
- Error messages with sufficient color contrast

### Touch & Mobile
- Minimum touch target size of 44x44px
- Touch-optimized gestures with `touch-action: manipulation`
- Responsive design across mobile, tablet, and desktop
- Smooth scrolling with momentum

### Reduced Motion
- Respects `prefers-reduced-motion` user preference
- Animations disabled for users who prefer reduced motion

### Form Accessibility
- All form inputs have associated labels
- Required fields clearly marked
- Error validation with descriptive messages
- Fieldsets and legends for grouped inputs

## Testing Checklist

- [x] Keyboard-only navigation works throughout the app
- [x] Screen reader announces all important changes
- [x] Color contrast meets WCAG AA standards
- [x] Focus indicators are visible
- [x] Touch targets are at least 44x44px
- [x] Text can be resized to 200%
- [x] Works with high contrast mode
- [x] Respects reduced motion preferences
- [x] Forms are properly labeled
- [x] Semantic HTML structure

## Browser & Assistive Technology Testing

Tested with:
- NVDA (Windows)
- JAWS (Windows)
- VoiceOver (macOS/iOS)
- TalkBack (Android)
- Keyboard-only navigation (Chrome, Firefox, Safari)
