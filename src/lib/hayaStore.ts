import { promises as fs } from 'fs';
import path from 'path';

export interface ProjectReply {
  id: string;
  sender: 'client' | 'engineer';
  author: string;
  text: string;
  time: string;
}

export interface ClientInquiry {
  id: string;
  name: string;
  contact: string;
  scope: string;
  createdAt: string;
  status: 'open' | 'replied';
  messages: ProjectReply[];
}

export interface ProjectImageItem {
  id: string;
  url: string;
  caption?: string;
}

export interface HayaProject {
  id: string;
  number: number; // 1, 2, 3...
  title: string;
  location: string;
  code: string;
  category: string;
  summary: string;
  highlights: string[];
  images: ProjectImageItem[];
  createdAt: string;
}

export interface HayaStoreData {
  projects: HayaProject[];
  inquiries: ClientInquiry[];
}

const DATA_FILE = path.join(process.cwd(), '.data', 'haya-store.json');

const SEED_DATA: HayaStoreData = {
  projects: [
    {
      id: 'proj-1',
      number: 1,
      title: 'Koma Rock Multi-Storey RC Frame & Review',
      location: 'Nairobi, Kenya',
      code: 'Eurocode 2',
      category: 'Structural Review & Design',
      summary:
        'Independent structural check, column-grid optimization, and reinforcement detailing for a commercial/residential concrete frame.',
      highlights: ['EC2 moment & shear audit', 'Optimized slab depths', 'Bar bending schedule check'],
      images: [],
      createdAt: '2026-01-15',
    },
  ],
  inquiries: [
    {
      id: 'inq-sample-1',
      name: 'Sample Client',
      contact: '+254700000000',
      scope: 'Direct Engineering Review',
      createdAt: '2026-01-20',
      status: 'open',
      messages: [
        {
          id: 'm-1',
          sender: 'client',
          author: 'Sample Client',
          text: 'Need a peer review on a 3-storey EC2 frame and 3.5 m basement wall.',
          time: '09:15',
        },
      ],
    },
  ],
};

let memoryStore: HayaStoreData = structuredClone(SEED_DATA);

export async function readStore(): Promise<HayaStoreData> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as HayaStoreData;
    memoryStore = {
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
    };
    return memoryStore;
  } catch {
    return memoryStore;
  }
}

export async function writeStore(next: HayaStoreData): Promise<void> {
  memoryStore = next;
  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(next, null, 2), 'utf8');
  } catch {
    // Read-only serverless filesystem fallback: keep in memory for the instance lifetime
  }
}
