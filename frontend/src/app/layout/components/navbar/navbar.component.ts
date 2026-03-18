import { Component, inject, computed, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ThemeService } from '@core/services/theme/theme.service';
import { FaucetService } from '@core/services/faucet/faucet.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { WalletConnectorComponent } from '@shared/components/wallet-connector/wallet-connector.component';
import { FaucetModalComponent } from '@shared/components/faucet-modal/faucet-modal.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, WalletConnectorComponent, FaucetModalComponent],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
})
export class NavbarComponent {
  private readonly themeService = inject(ThemeService);
  private readonly faucetService = inject(FaucetService);
  private readonly walletService = inject(WalletService);

  readonly currentTheme = this.themeService.currentTheme;
  readonly canClaim = this.faucetService.canClaim;
  readonly isLoading = this.faucetService.isLoading;
  readonly isConnected = this.walletService.isConnected;
  readonly faucetModal = viewChild.required<FaucetModalComponent>('faucetModal');

  isMenuOpen = false;

  navigationLinks = [
    { path: '/dashboard', label: 'Home' },
    { path: '/learn', label: 'Learn' },
    { path: '/about', label: 'About' },
  ];

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  openFaucetModal(): void {
    this.faucetModal().open();
  }
}
