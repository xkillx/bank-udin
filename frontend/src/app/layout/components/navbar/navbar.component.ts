import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { WalletConnectorComponent } from '@shared/components/wallet-connector/wallet-connector.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, WalletConnectorComponent],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
})
export class NavbarComponent {
  private router = inject(Router);

  readonly isMenuOpen = false;

  navigationLinks = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/learn', label: 'How It Works' },
    { path: '/about', label: 'About' },
  ];

  toggleMenu(): void {
    // For mobile menu - to be implemented
  }
}
