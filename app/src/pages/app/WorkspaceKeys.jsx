import React from 'react';
import Workspace from '../../components/Workspace.jsx';
import Settings from './Settings.jsx';

export default function WorkspaceKeys() {
  return (
    <Workspace active="keys">
      <Settings embedded />
    </Workspace>
  );
}
