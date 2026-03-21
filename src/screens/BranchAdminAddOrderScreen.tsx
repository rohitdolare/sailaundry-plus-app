import React from 'react';
import { RegisteredUser } from '../services/customerService';
import type { BranchAdminTabId } from './branchAdminTabs';
import CreateOrderScreen from './CreateOrderScreen';

type Props = {
  user: RegisteredUser;
  accessToken: string | null;
  onNavigate: (tab: BranchAdminTabId) => void;
};

export default function BranchAdminAddOrderScreen({ user, accessToken, onNavigate }: Props) {
  return (
    <CreateOrderScreen
      user={user}
      accessToken={accessToken}
      mode="branchAdmin"
      onCreated={() => onNavigate('orders')}
    />
  );
}
