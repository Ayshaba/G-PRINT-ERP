// Matrice d'accès — doit rester cohérente avec les policies RLS de supabase/schema.sql
export const ROLES = {
  admin: 'Administrateur',
  commercial: 'Resp. commercial',
  graphiste: 'Graphiste',
  technicien: 'Technicien',
  comptable: 'Comptable'
}

export const MODULES = [
  { key: 'dashboard', path: '/', label: 'Tableau de bord', short: 'Accueil', icon: 'dashboard', roles: ['admin', 'commercial', 'comptable'] },
  { key: 'clients', path: '/clients', label: 'Clients (CRM)', short: 'Clients', icon: 'groups', roles: ['admin', 'commercial', 'graphiste', 'comptable'] },
  { key: 'devis', path: '/devis', label: 'Devis', short: 'Devis', icon: 'request_quote', roles: ['admin', 'commercial', 'graphiste', 'comptable'] },
  { key: 'commandes', path: '/commandes', label: 'Commandes', short: 'Commandes', icon: 'shopping_bag', roles: ['admin', 'commercial', 'graphiste', 'technicien', 'comptable'] },
  { key: 'production', path: '/production', label: 'Production atelier', short: 'Atelier', icon: 'print', roles: ['admin', 'commercial', 'graphiste', 'technicien', 'comptable'] },
  { key: 'caisse', path: '/caisse', label: 'Facturation & Caisse', short: 'Caisse', icon: 'point_of_sale', roles: ['admin', 'commercial', 'comptable'] },
  { key: 'stocks', path: '/stocks', label: 'Stocks & Matières', short: 'Stocks', icon: 'inventory_2', roles: ['admin', 'commercial', 'technicien'], divider: true },
  { key: 'depenses', path: '/depenses', label: 'Dépenses', short: 'Dépenses', icon: 'receipt_long', roles: ['admin', 'comptable'] },
  { key: 'documents', path: '/documents', label: 'Documents', short: 'Documents', icon: 'folder_open', roles: ['admin', 'commercial', 'graphiste', 'technicien', 'comptable'] },
  { key: 'equipe', path: '/equipe', label: 'Équipe & Rôles', short: 'Équipe', icon: 'manage_accounts', roles: ['admin'] }
]

// Qui peut écrire (créer / modifier) dans chaque module
export const WRITE = {
  clients: ['admin', 'commercial'],
  devis: ['admin', 'commercial'],
  commandes_create: ['admin', 'commercial'],
  commandes_update: ['admin', 'commercial', 'graphiste', 'technicien'],
  commandes_delete: ['admin'],
  caisse: ['admin', 'commercial', 'comptable'],
  stock_items: ['admin'],
  stock_mouvements: ['admin', 'technicien'],
  depenses: ['admin', 'comptable'],
  documents: ['admin', 'commercial', 'graphiste', 'comptable'],
  equipe: ['admin']
}

export const can = (role, key) => (WRITE[key] || []).includes(role)
export const allowedModules = (role) => MODULES.filter((m) => m.roles.includes(role))
