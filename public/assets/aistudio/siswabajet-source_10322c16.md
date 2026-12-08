# SiswaBajet - full project source (single file)

This file contains EVERY source file of the SiswaBajet app. Each file starts with a line `### FILE: <path>` followed by its full content inside a code fence.

To use: recreate each file at exactly that path with exactly that content. Do not rewrite, simplify, or skip any file.

Not included (binary or generated): `public/*.png` (PWA icons - keep the existing ones), `package-lock.json` (run `npm install`), and the `design/` mockups.

## File index

- `.env.example`
- `.gitignore`
- `README.md`
- `eslint.config.js`
- `firebase-applet-config.json`
- `firebase-blueprint.json`
- `firestore.rules`
- `index.html`
- `metadata.json`
- `package.json`
- `public/icon.svg`
- `security_spec.md`
- `tsconfig.json`
- `vercel.json`
- `vite.config.ts`
- `vitest.config.ts`
- `api/ai/[action].ts`
- `server.ts`
- `src/App.tsx`
- `src/aiClient.ts`
- `src/firebase.ts`
- `src/firebaseSync.ts`
- `src/i18n.ts`
- `src/imageUtils.ts`
- `src/index.css`
- `src/main.tsx`
- `src/store.test.ts`
- `src/store.ts`
- `src/types.ts`
- `src/components/AiAssistantModal.tsx`
- `src/components/AppShell.tsx`
- `src/components/AuthView.tsx`
- `src/components/BudgetPlanView.tsx`
- `src/components/CategoryIcon.tsx`
- `src/components/DashboardView.tsx`
- `src/components/ErrorBoundary.tsx`
- `src/components/ExpensesView.tsx`
- `src/components/GroupsView.tsx`
- `src/components/InsightsView.tsx`
- `src/components/OnboardingModal.tsx`
- `src/components/PwaHelpers.tsx`
- `src/components/QuickAddModal.tsx`
- `src/components/ReceiptScannerModal.tsx`
- `src/components/SplitBillWizard.tsx`
- `firestore.rules.test.ts`
- `tests/ai-handler.test.ts`

---

### FILE: .env.example

````bash
# GEMINI_API_KEY: Required for Gemini AI features (/api/ai/*).
# Set this in Vercel Project Settings > Environment Variables (or AI Studio Secrets).
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
APP_URL="MY_APP_URL"

# Optional: override the Gemini model used by /api/ai/* (default is set in api/ai/[action].ts).
# GEMINI_MODEL=""

# Firebase project id used to verify the sign-in token on every AI request.
# Defaults to the project in firebase-applet-config.json. Set it if you use a different project.
# FIREBASE_PROJECT_ID=""

# Optional Firebase overrides for Vercel (defaults to firebase-applet-config.json if unset):
# VITE_FIREBASE_API_KEY=""
# VITE_FIREBASE_AUTH_DOMAIN=""
# VITE_FIREBASE_PROJECT_ID=""
# VITE_FIREBASE_APP_ID=""
# VITE_FIREBASE_DATABASE_ID=""
````

### FILE: .gitignore

````
node_modules/
build/
dist/
coverage/
.DS_Store
*.log
.env*
!.env.example
````

### FILE: README.md

````md
# SiswaBajet

Bilingual (BM/EN) campus budget tracker and split-bill app for Malaysian students.
React + Vite + Firebase (Auth, Firestore) + Gemini AI. Installable PWA.

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY`
3. `npm run dev`

Scripts: `npm run lint` (typecheck), `npm test` (unit tests), `npm run build`.

## Deploy to Vercel

1. Import the repo in Vercel (framework: Vite is detected from `vercel.json`).
2. Add the environment variable `GEMINI_API_KEY`.
3. In Firebase Console > Authentication > Settings > Authorized domains, add your Vercel domain.
4. Publish `firestore.rules` (Firebase Console > Firestore > Rules).

## Security notes

- Every `/api/ai/*` call needs a valid Firebase sign-in token (verified server-side) and is
  rate-limited per user. Without a token the API answers 401.
- Firestore rules are default-deny; each user can only read and write their own data.
- Recommended in Google Cloud Console: restrict the Firebase Web API key to your domains, and
  turn on Firebase App Check.

## Project layout

- `api/ai/[action].ts` - the single AI endpoint (chat, insights, scan-receipt). Used by Vercel
  and by `server.ts` for local/AI Studio runs.
- `src/store.ts` - date helpers (Asia/Kuala_Lumpur), budget metrics, cumulative carry-over, CSV export.
- `src/firebaseSync.ts` - Firestore listeners and writes.
- `tests/` and `src/*.test.ts` - unit tests (`npm test`).
````

### FILE: eslint.config.js

````js
import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
````

### FILE: firebase-applet-config.json

````json
{
  "projectId": "tactical-smile-ng33w",
  "appId": "1:903351859733:web:95380b7cf00a03d56cec1c",
  "apiKey": "AIzaSyApdPDTscMb9oUmmKqrc7Z623eIRVUFT8s",
  "authDomain": "tactical-smile-ng33w.firebaseapp.com",
  "firestoreDatabaseId": "ai-studio-01258511-deef-464b-8ef3-e0f833eae5fe",
  "storageBucket": "tactical-smile-ng33w.firebasestorage.app",
  "messagingSenderId": "903351859733",
  "measurementId": "",
  "oAuthClientId": "903351859733-5u5eid3ube5hsgdtopi248hbo12b5vuq.apps.googleusercontent.com",
  "recaptchaSiteKey": ""
}
````

### FILE: firebase-blueprint.json

````json
{
  "entities": {
    "UserBudgetProfile": {
      "title": "UserBudgetProfile",
      "description": "Student user's budget configuration, theme, onboarding, and reminder preferences (non-PII).",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "displayName": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "firstName": {
          "type": "string",
          "minLength": 1,
          "maxLength": 40
        },
        "campus": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "lang": {
          "type": "string",
          "enum": ["en", "bm"]
        },
        "theme": {
          "type": "string",
          "enum": ["light", "dark"]
        },
        "paydayDay": {
          "type": "integer"
        },
        "monthlyAllowance": {
          "type": "number"
        },
        "carryOverEnabled": {
          "type": "boolean"
        },
        "onboardingCompleted": {
          "type": "boolean"
        },
        "reminderPrefs": {
          "type": "object"
        },
        "savingsGoal": {
          "type": "number"
        },
        "savedThisMonth": {
          "type": "number"
        },
        "seeded": {
          "type": "boolean"
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "displayName",
        "firstName",
        "campus",
        "lang",
        "paydayDay",
        "savingsGoal",
        "savedThisMonth",
        "seeded",
        "createdAt",
        "updatedAt"
      ]
    },
    "UserPrivateInfo": {
      "title": "UserPrivateInfo",
      "description": "Isolated PII document for the authenticated student.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "email": {
          "type": "string",
          "minLength": 3,
          "maxLength": 160
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": ["ownerId", "email", "createdAt", "updatedAt"]
    },
    "CategoryBudget": {
      "title": "CategoryBudget",
      "description": "Expense category with icon, color, and optional monthly budget limit.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 50
        },
        "nameBm": {
          "type": "string",
          "maxLength": 50
        },
        "icon": {
          "type": "string",
          "minLength": 1,
          "maxLength": 40
        },
        "color": {
          "type": "string",
          "minLength": 1,
          "maxLength": 30
        },
        "monthlyBudget": {
          "type": "number"
        },
        "isDefault": {
          "type": "boolean"
        },
        "order": {
          "type": "integer"
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "name",
        "icon",
        "color",
        "monthlyBudget",
        "isDefault",
        "order",
        "createdAt",
        "updatedAt"
      ]
    },
    "Expense": {
      "title": "Expense",
      "description": "A personal campus expense logged by the student.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "description": {
          "type": "string",
          "minLength": 0,
          "maxLength": 120
        },
        "amount": {
          "type": "number"
        },
        "category": {
          "type": "string",
          "minLength": 1,
          "maxLength": 50
        },
        "paymentMethod": {
          "type": "string",
          "enum": ["Cash", "DuitNow", "TNG eWallet", "Card", "Bank", "DuitNow QR", "Debit Card"]
        },
        "dateLabel": {
          "type": "string",
          "minLength": 1,
          "maxLength": 60
        },
        "dateMs": {
          "type": "number"
        },
        "dateKey": {
          "type": "string",
          "minLength": 10,
          "maxLength": 10
        },
        "monthKey": {
          "type": "string",
          "minLength": 7,
          "maxLength": 7
        },
        "isToday": {
          "type": "boolean"
        },
        "isOneOff": {
          "type": "boolean"
        },
        "groupTag": {
          "type": "string",
          "maxLength": 60
        },
        "recurringId": {
          "type": "string",
          "maxLength": 128
        },
        "createdAtMs": {
          "type": "number"
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "description",
        "amount",
        "category",
        "paymentMethod",
        "dateLabel",
        "isToday",
        "isOneOff",
        "groupTag",
        "createdAtMs",
        "createdAt",
        "updatedAt"
      ]
    },
    "IncomeSource": {
      "title": "IncomeSource",
      "description": "Monthly recurring or one-off income source (PTPTN, JPA, MARA, family allowance, part-time).",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "monthlyAmount": {
          "type": "number"
        },
        "sourceType": {
          "type": "string",
          "enum": ["allowance", "ptptn", "jpa", "mara", "part_time", "other"]
        },
        "icon": {
          "type": "string",
          "minLength": 1,
          "maxLength": 40
        },
        "isRecurring": {
          "type": "boolean"
        },
        "isSemesterSmoothed": {
          "type": "boolean"
        },
        "semesterTotal": {
          "type": "number"
        },
        "semesterMonths": {
          "type": "integer"
        },
        "dateMs": {
          "type": "number"
        },
        "dateKey": {
          "type": "string",
          "maxLength": 10
        },
        "monthKey": {
          "type": "string",
          "maxLength": 16
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "name",
        "monthlyAmount",
        "icon",
        "isSemesterSmoothed",
        "semesterTotal",
        "semesterMonths",
        "createdAt",
        "updatedAt"
      ]
    },
    "FixedCommitment": {
      "title": "FixedCommitment",
      "description": "Recurring monthly commitment such as rent, utilities, or Unifi.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "amount": {
          "type": "number"
        },
        "icon": {
          "type": "string",
          "minLength": 1,
          "maxLength": 40
        },
        "iconColorClass": {
          "type": "string",
          "minLength": 1,
          "maxLength": 40
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "name",
        "amount",
        "icon",
        "iconColorClass",
        "createdAt",
        "updatedAt"
      ]
    },
    "RecurringTransaction": {
      "title": "RecurringTransaction",
      "description": "Scheduled recurring expense or income rule that auto-creates entries.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "kind": {
          "type": "string",
          "enum": ["expense", "income"]
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "amount": {
          "type": "number"
        },
        "category": {
          "type": "string",
          "minLength": 1,
          "maxLength": 50
        },
        "paymentMethod": {
          "type": "string",
          "enum": ["Cash", "DuitNow", "TNG eWallet", "Card", "Bank", "DuitNow QR", "Debit Card"]
        },
        "frequency": {
          "type": "string",
          "enum": ["weekly", "monthly"]
        },
        "dayOfMonth": {
          "type": "integer"
        },
        "dayOfWeek": {
          "type": "integer"
        },
        "nextDueDateKey": {
          "type": "string",
          "minLength": 10,
          "maxLength": 10
        },
        "lastGeneratedDateKey": {
          "type": "string",
          "maxLength": 10
        },
        "active": {
          "type": "boolean"
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "kind",
        "title",
        "amount",
        "category",
        "paymentMethod",
        "frequency",
        "dayOfMonth",
        "dayOfWeek",
        "nextDueDateKey",
        "lastGeneratedDateKey",
        "active",
        "createdAt",
        "updatedAt"
      ]
    },
    "SavingsGoal": {
      "title": "SavingsGoal",
      "description": "Student savings target with current saved progress and target date.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "targetAmount": {
          "type": "number"
        },
        "currentAmount": {
          "type": "number"
        },
        "targetDateKey": {
          "type": "string",
          "maxLength": 10
        },
        "icon": {
          "type": "string",
          "minLength": 1,
          "maxLength": 40
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "title",
        "targetAmount",
        "currentAmount",
        "targetDateKey",
        "icon",
        "createdAt",
        "updatedAt"
      ]
    },
    "SplitGroup": {
      "title": "SplitGroup",
      "description": "A housemate or study split-bill group.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "location": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "monthlyPool": {
          "type": "number"
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": ["ownerId", "name", "location", "monthlyPool", "createdAt", "updatedAt"]
    },
    "GroupMember": {
      "title": "GroupMember",
      "description": "Member inside a split-bill group (name only, optional phone).",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "groupId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 60
        },
        "initials": {
          "type": "string",
          "minLength": 1,
          "maxLength": 8
        },
        "phone": {
          "type": "string",
          "minLength": 0,
          "maxLength": 30
        },
        "avatarClass": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "groupId",
        "name",
        "initials",
        "phone",
        "avatarClass",
        "createdAt",
        "updatedAt"
      ]
    },
    "GroupBill": {
      "title": "GroupBill",
      "description": "Dated bill inside a split-bill group.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "groupId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 120
        },
        "subtotal": {
          "type": "number"
        },
        "serviceCharge": {
          "type": "number"
        },
        "sst": {
          "type": "number"
        },
        "total": {
          "type": "number"
        },
        "payerMemberId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 64
        },
        "payerName": {
          "type": "string",
          "minLength": 1,
          "maxLength": 60
        },
        "splitMethod": {
          "type": "string",
          "minLength": 1,
          "maxLength": 30
        },
        "dateMs": {
          "type": "number"
        },
        "dateKey": {
          "type": "string",
          "minLength": 10,
          "maxLength": 10
        },
        "monthKey": {
          "type": "string",
          "minLength": 7,
          "maxLength": 7
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "groupId",
        "title",
        "subtotal",
        "serviceCharge",
        "sst",
        "total",
        "payerMemberId",
        "payerName",
        "splitMethod",
        "dateMs",
        "dateKey",
        "monthKey",
        "createdAt",
        "updatedAt"
      ]
    },
    "GroupSettlement": {
      "title": "GroupSettlement",
      "description": "A split-bill settlement ledger entry linked to a group.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "groupId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "billId": {
          "type": "string",
          "maxLength": 128
        },
        "fromMemberId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 64
        },
        "fromName": {
          "type": "string",
          "minLength": 1,
          "maxLength": 60
        },
        "fromInitials": {
          "type": "string",
          "minLength": 1,
          "maxLength": 8
        },
        "toMemberId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 64
        },
        "toName": {
          "type": "string",
          "minLength": 1,
          "maxLength": 60
        },
        "toInitials": {
          "type": "string",
          "minLength": 1,
          "maxLength": 8
        },
        "description": {
          "type": "string",
          "minLength": 1,
          "maxLength": 120
        },
        "amount": {
          "type": "number"
        },
        "duitNowPhone": {
          "type": "string",
          "minLength": 0,
          "maxLength": 30
        },
        "status": {
          "type": "string",
          "enum": ["action_needed", "pending_confirmation", "settled"]
        },
        "paidVia": {
          "type": "string",
          "maxLength": 60
        },
        "updatedLabel": {
          "type": "string",
          "maxLength": 60
        },
        "dateMs": {
          "type": "number"
        },
        "dateKey": {
          "type": "string",
          "maxLength": 10
        },
        "monthKey": {
          "type": "string",
          "maxLength": 7
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "groupId",
        "fromMemberId",
        "fromName",
        "fromInitials",
        "toMemberId",
        "toName",
        "toInitials",
        "description",
        "amount",
        "duitNowPhone",
        "status",
        "paidVia",
        "updatedLabel",
        "createdAt",
        "updatedAt"
      ]
    },
    "AiInsightTip": {
      "title": "AiInsightTip",
      "description": "Saved campus insight tip card.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "icon": {
          "type": "string",
          "minLength": 1,
          "maxLength": 40
        },
        "badge": {
          "type": "string",
          "minLength": 1,
          "maxLength": 40
        },
        "badgeTone": {
          "type": "string",
          "enum": ["success", "warning", "primary"]
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "description": {
          "type": "string",
          "minLength": 1,
          "maxLength": 240
        },
        "order": {
          "type": "integer"
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "icon",
        "badge",
        "badgeTone",
        "title",
        "description",
        "order",
        "createdAt",
        "updatedAt"
      ]
    }
  },
  "firestore": {
    "/users/{userId}": {
      "schema": { "$ref": "#/entities/UserBudgetProfile" },
      "description": "Authenticated student budget configuration and display profile."
    },
    "/users/{userId}/private/{docId}": {
      "schema": { "$ref": "#/entities/UserPrivateInfo" },
      "description": "Isolated PII document storing the student's email."
    },
    "/users/{userId}/categories/{categoryId}": {
      "schema": { "$ref": "#/entities/CategoryBudget" },
      "description": "Default and custom expense categories with monthly budget limits."
    },
    "/users/{userId}/expenses/{expenseId}": {
      "schema": { "$ref": "#/entities/Expense" },
      "description": "Student's personal expenses ledger."
    },
    "/users/{userId}/incomeSources/{incomeId}": {
      "schema": { "$ref": "#/entities/IncomeSource" },
      "description": "Student's income sources including recurring and one-off entries."
    },
    "/users/{userId}/commitments/{commitmentId}": {
      "schema": { "$ref": "#/entities/FixedCommitment" },
      "description": "Student's monthly fixed commitments."
    },
    "/users/{userId}/recurring/{recurringId}": {
      "schema": { "$ref": "#/entities/RecurringTransaction" },
      "description": "Scheduled recurring transactions."
    },
    "/users/{userId}/savingsGoals/{goalId}": {
      "schema": { "$ref": "#/entities/SavingsGoal" },
      "description": "Student savings goals with progress and target date."
    },
    "/users/{userId}/groups/{groupId}": {
      "schema": { "$ref": "#/entities/SplitGroup" },
      "description": "Student's split-bill groups."
    },
    "/users/{userId}/groups/{groupId}/members/{memberId}": {
      "schema": { "$ref": "#/entities/GroupMember" },
      "description": "Members belonging to a split-bill group."
    },
    "/users/{userId}/groups/{groupId}/bills/{billId}": {
      "schema": { "$ref": "#/entities/GroupBill" },
      "description": "Dated split bills belonging to a split-bill group."
    },
    "/users/{userId}/settlements/{settlementId}": {
      "schema": { "$ref": "#/entities/GroupSettlement" },
      "description": "Group bill settlements and payment statuses."
    },
    "/users/{userId}/aiInsights/{insightId}": {
      "schema": { "$ref": "#/entities/AiInsightTip" },
      "description": "Personalized AI campus insight cards."
    }
  }
}
````

### FILE: firestore.rules

````
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Global Safety Net (Default-Deny)
    match /{document=**} {
      allow read, write: if false;
    }

    // Hardened Global Helpers
    function incoming() {
      return request.resource.data;
    }
    function existing() {
      return resource.data;
    }
    function isSignedIn() {
      return request.auth != null;
    }
    function isOwner(userId) {
      return isSignedIn() && request.auth.uid == userId;
    }
    function isValidId(id) {
      return id is string && id.size() >= 1 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$');
    }
    function isValidStr(val, minLen, maxLen) {
      return val is string && val.size() >= minLen && val.size() <= maxLen;
    }
    function isImmutableOwnerAndCreatedAt() {
      return incoming().ownerId == existing().ownerId
        && incoming().createdAt == existing().createdAt;
    }
    function isValidReminderPrefs(prefs) {
      return prefs is map
        && prefs.keys().hasAll(['budget80', 'overDailyLimit', 'monthEnd3Days', 'unpaidSplitBill', 'recurringTomorrow'])
        && prefs.keys().hasOnly(['budget80', 'overDailyLimit', 'monthEnd3Days', 'unpaidSplitBill', 'recurringTomorrow'])
        && prefs.budget80 is bool
        && prefs.overDailyLimit is bool
        && prefs.monthEnd3Days is bool
        && prefs.unpaidSplitBill is bool
        && prefs.recurringTomorrow is bool;
    }

    // Validation Blueprints
    function isValidUserBudgetProfile(data, userId) {
      return data.keys().hasAll([
          'ownerId', 'displayName', 'firstName', 'campus', 'lang',
          'paydayDay', 'savingsGoal', 'savedThisMonth', 'seeded', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId', 'displayName', 'firstName', 'campus', 'lang', 'theme',
          'paydayDay', 'monthlyAllowance', 'carryOverEnabled', 'onboardingCompleted',
          'reminderPrefs', 'savingsGoal', 'savedThisMonth', 'seeded', 'createdAt', 'updatedAt'
        ])
        && data.ownerId == userId
        && isValidId(data.ownerId)
        && isValidStr(data.displayName, 1, 80)
        && isValidStr(data.firstName, 1, 40)
        && isValidStr(data.campus, 1, 80)
        && data.lang in ['en', 'bm']
        && (!('theme' in data) || data.theme in ['light', 'dark'])
        && data.paydayDay is int && data.paydayDay >= 1 && data.paydayDay <= 31
        && (!('monthlyAllowance' in data) || (data.monthlyAllowance is number && data.monthlyAllowance >= 0 && data.monthlyAllowance <= 100000))
        && (!('carryOverEnabled' in data) || data.carryOverEnabled is bool)
        && (!('onboardingCompleted' in data) || data.onboardingCompleted is bool)
        && (!('reminderPrefs' in data) || isValidReminderPrefs(data.reminderPrefs))
        && data.savingsGoal is number && data.savingsGoal >= 0 && data.savingsGoal <= 100000
        && data.savedThisMonth is number && data.savedThisMonth >= 0 && data.savedThisMonth <= 100000
        && data.seeded is bool
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidUserPrivateInfo(data, userId) {
      return data.keys().hasAll(['ownerId', 'email', 'createdAt', 'updatedAt'])
        && data.keys().hasOnly(['ownerId', 'email', 'createdAt', 'updatedAt'])
        && data.ownerId == userId
        && isValidId(data.ownerId)
        && isValidStr(data.email, 3, 160)
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidCategoryBudget(data, userId) {
      return data.keys().hasAll([
          'ownerId', 'name', 'icon', 'color', 'monthlyBudget', 'isDefault', 'order', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId', 'name', 'nameBm', 'icon', 'color', 'monthlyBudget', 'isDefault', 'order', 'createdAt', 'updatedAt'
        ])
        && data.ownerId == userId
        && isValidId(data.ownerId)
        && isValidStr(data.name, 1, 50)
        && (!('nameBm' in data) || (data.nameBm is string && data.nameBm.size() <= 50))
        && isValidStr(data.icon, 1, 40)
        && isValidStr(data.color, 1, 30)
        && data.monthlyBudget is number && data.monthlyBudget >= 0 && data.monthlyBudget <= 100000
        && data.isDefault is bool
        && data.order is int && data.order >= 0 && data.order <= 200
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidExpense(data, userId) {
      return data.keys().hasAll([
          'ownerId', 'description', 'amount', 'category', 'paymentMethod',
          'dateLabel', 'isToday', 'isOneOff', 'groupTag', 'createdAtMs', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId', 'description', 'amount', 'category', 'paymentMethod',
          'dateLabel', 'dateMs', 'dateKey', 'monthKey', 'isToday', 'isOneOff',
          'groupTag', 'recurringId', 'createdAtMs', 'createdAt', 'updatedAt'
        ])
        && data.ownerId == userId
        && isValidId(data.ownerId)
        && data.description is string && data.description.size() <= 120
        && data.amount is number && data.amount > 0 && data.amount <= 100000
        && isValidStr(data.category, 1, 50)
        && data.paymentMethod in ['Cash', 'DuitNow', 'TNG eWallet', 'Card', 'Bank', 'DuitNow QR', 'Debit Card']
        && isValidStr(data.dateLabel, 1, 60)
        && (!('dateMs' in data) || (data.dateMs is number && data.dateMs > 0))
        && (!('dateKey' in data) || (data.dateKey is string && data.dateKey.size() == 10))
        && (!('monthKey' in data) || (data.monthKey is string && data.monthKey.size() == 7))
        && data.isToday is bool
        && data.isOneOff is bool
        && data.groupTag is string && data.groupTag.size() <= 60
        && (!('recurringId' in data) || (data.recurringId is string && data.recurringId.size() <= 128))
        && data.createdAtMs is number && data.createdAtMs > 0
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidIncomeSource(data, userId) {
      return data.keys().hasAll([
          'ownerId', 'name', 'monthlyAmount', 'icon', 'isSemesterSmoothed',
          'semesterTotal', 'semesterMonths', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId', 'name', 'monthlyAmount', 'sourceType', 'icon', 'isRecurring',
          'isSemesterSmoothed', 'semesterTotal', 'semesterMonths',
          'dateMs', 'dateKey', 'monthKey', 'createdAt', 'updatedAt'
        ])
        && data.ownerId == userId
        && isValidId(data.ownerId)
        && isValidStr(data.name, 1, 80)
        && data.monthlyAmount is number && data.monthlyAmount >= 0 && data.monthlyAmount <= 100000
        && (!('sourceType' in data) || data.sourceType in ['allowance', 'ptptn', 'jpa', 'mara', 'part_time', 'other'])
        && isValidStr(data.icon, 1, 40)
        && (!('isRecurring' in data) || data.isRecurring is bool)
        && data.isSemesterSmoothed is bool
        && data.semesterTotal is number && data.semesterTotal >= 0 && data.semesterTotal <= 500000
        && data.semesterMonths is int && data.semesterMonths >= 1 && data.semesterMonths <= 12
        && (!('dateMs' in data) || (data.dateMs is number && data.dateMs > 0))
        && (!('dateKey' in data) || (data.dateKey is string && data.dateKey.size() <= 10))
        && (!('monthKey' in data) || (data.monthKey is string && data.monthKey.size() <= 16))
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidFixedCommitment(data, userId) {
      return data.keys().hasAll([
          'ownerId', 'name', 'amount', 'icon', 'iconColorClass', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId', 'name', 'amount', 'icon', 'iconColorClass', 'createdAt', 'updatedAt'
        ])
        && data.ownerId == userId
        && isValidId(data.ownerId)
        && isValidStr(data.name, 1, 80)
        && data.amount is number && data.amount >= 0 && data.amount <= 100000
        && isValidStr(data.icon, 1, 40)
        && isValidStr(data.iconColorClass, 1, 40)
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidRecurringTransaction(data, userId) {
      return data.keys().hasAll([
          'ownerId', 'kind', 'title', 'amount', 'category', 'paymentMethod',
          'frequency', 'dayOfMonth', 'dayOfWeek', 'nextDueDateKey', 'lastGeneratedDateKey',
          'active', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId', 'kind', 'title', 'amount', 'category', 'paymentMethod',
          'frequency', 'dayOfMonth', 'dayOfWeek', 'nextDueDateKey', 'lastGeneratedDateKey',
          'active', 'createdAt', 'updatedAt'
        ])
        && data.ownerId == userId
        && isValidId(data.ownerId)
        && data.kind in ['expense', 'income']
        && isValidStr(data.title, 1, 80)
        && data.amount is number && data.amount > 0 && data.amount <= 100000
        && isValidStr(data.category, 1, 50)
        && data.paymentMethod in ['Cash', 'DuitNow', 'TNG eWallet', 'Card', 'Bank', 'DuitNow QR', 'Debit Card']
        && data.frequency in ['weekly', 'monthly']
        && data.dayOfMonth is int && data.dayOfMonth >= 1 && data.dayOfMonth <= 31
        && data.dayOfWeek is int && data.dayOfWeek >= 0 && data.dayOfWeek <= 6
        && isValidStr(data.nextDueDateKey, 10, 10)
        && data.lastGeneratedDateKey is string && data.lastGeneratedDateKey.size() <= 10
        && data.active is bool
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidSavingsGoal(data, userId) {
      return data.keys().hasAll([
          'ownerId', 'title', 'targetAmount', 'currentAmount', 'targetDateKey', 'icon', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId', 'title', 'targetAmount', 'currentAmount', 'targetDateKey', 'icon', 'createdAt', 'updatedAt'
        ])
        && data.ownerId == userId
        && isValidId(data.ownerId)
        && isValidStr(data.title, 1, 80)
        && data.targetAmount is number && data.targetAmount > 0 && data.targetAmount <= 1000000
        && data.currentAmount is number && data.currentAmount >= 0 && data.currentAmount <= 1000000
        && data.targetDateKey is string && data.targetDateKey.size() <= 10
        && isValidStr(data.icon, 1, 40)
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidSplitGroup(data, userId) {
      return data.keys().hasAll(['ownerId', 'name', 'location', 'monthlyPool', 'createdAt', 'updatedAt'])
        && data.keys().hasOnly(['ownerId', 'name', 'location', 'monthlyPool', 'createdAt', 'updatedAt'])
        && data.ownerId == userId
        && isValidId(data.ownerId)
        && isValidStr(data.name, 1, 80)
        && isValidStr(data.location, 1, 80)
        && data.monthlyPool is number && data.monthlyPool >= 0 && data.monthlyPool <= 100000
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidGroupMember(data, userId, groupId) {
      return data.keys().hasAll([
          'ownerId', 'groupId', 'name', 'initials', 'phone', 'avatarClass', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId', 'groupId', 'name', 'initials', 'phone', 'avatarClass', 'createdAt', 'updatedAt'
        ])
        && data.ownerId == userId
        && data.groupId == groupId
        && isValidId(data.ownerId)
        && isValidId(data.groupId)
        && isValidStr(data.name, 1, 60)
        && isValidStr(data.initials, 1, 8)
        && data.phone is string && data.phone.size() <= 30
        && isValidStr(data.avatarClass, 1, 80)
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidGroupBill(data, userId, groupId) {
      return data.keys().hasAll([
          'ownerId', 'groupId', 'title', 'subtotal', 'serviceCharge', 'sst', 'total',
          'payerMemberId', 'payerName', 'splitMethod', 'dateMs', 'dateKey', 'monthKey',
          'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId', 'groupId', 'title', 'subtotal', 'serviceCharge', 'sst', 'total',
          'payerMemberId', 'payerName', 'splitMethod', 'dateMs', 'dateKey', 'monthKey',
          'createdAt', 'updatedAt'
        ])
        && data.ownerId == userId
        && data.groupId == groupId
        && isValidId(data.ownerId)
        && isValidId(data.groupId)
        && isValidStr(data.title, 1, 120)
        && data.subtotal is number && data.subtotal >= 0 && data.subtotal <= 100000
        && data.serviceCharge is number && data.serviceCharge >= 0 && data.serviceCharge <= 50000
        && data.sst is number && data.sst >= 0 && data.sst <= 50000
        && data.total is number && data.total > 0 && data.total <= 150000
        && isValidStr(data.payerMemberId, 1, 64)
        && isValidStr(data.payerName, 1, 60)
        && isValidStr(data.splitMethod, 1, 30)
        && data.dateMs is number && data.dateMs > 0
        && isValidStr(data.dateKey, 10, 10)
        && isValidStr(data.monthKey, 7, 7)
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidGroupSettlement(data, userId) {
      return data.keys().hasAll([
          'ownerId', 'groupId', 'fromMemberId', 'fromName', 'fromInitials',
          'toMemberId', 'toName', 'toInitials', 'description', 'amount',
          'duitNowPhone', 'status', 'paidVia', 'updatedLabel', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId', 'groupId', 'billId', 'fromMemberId', 'fromName', 'fromInitials',
          'toMemberId', 'toName', 'toInitials', 'description', 'amount',
          'duitNowPhone', 'status', 'paidVia', 'updatedLabel',
          'dateMs', 'dateKey', 'monthKey', 'createdAt', 'updatedAt'
        ])
        && data.ownerId == userId
        && isValidId(data.ownerId)
        && isValidId(data.groupId)
        && (!('billId' in data) || (data.billId is string && data.billId.size() <= 128))
        && isValidStr(data.fromMemberId, 1, 64)
        && isValidStr(data.fromName, 1, 60)
        && isValidStr(data.fromInitials, 1, 8)
        && isValidStr(data.toMemberId, 1, 64)
        && isValidStr(data.toName, 1, 60)
        && isValidStr(data.toInitials, 1, 8)
        && isValidStr(data.description, 1, 120)
        && data.amount is number && data.amount >= 0 && data.amount <= 100000
        && data.duitNowPhone is string && data.duitNowPhone.size() <= 30
        && data.status in ['action_needed', 'pending_confirmation', 'settled']
        && data.paidVia is string && data.paidVia.size() <= 60
        && data.updatedLabel is string && data.updatedLabel.size() <= 60
        && (!('dateMs' in data) || (data.dateMs is number && data.dateMs > 0))
        && (!('dateKey' in data) || (data.dateKey is string && data.dateKey.size() <= 10))
        && (!('monthKey' in data) || (data.monthKey is string && data.monthKey.size() <= 7))
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidAiInsightTip(data, userId) {
      return data.keys().hasAll([
          'ownerId', 'icon', 'badge', 'badgeTone', 'title', 'description', 'order', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId', 'icon', 'badge', 'badgeTone', 'title', 'description', 'order', 'createdAt', 'updatedAt'
        ])
        && data.ownerId == userId
        && isValidId(data.ownerId)
        && isValidStr(data.icon, 1, 40)
        && isValidStr(data.badge, 1, 40)
        && data.badgeTone in ['success', 'warning', 'primary']
        && isValidStr(data.title, 1, 80)
        && isValidStr(data.description, 1, 240)
        && data.order is int && data.order >= 0 && data.order <= 20
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    // Collection Match Blocks
    match /users/{userId} {
      allow get: if isValidId(userId) && isOwner(userId);
      allow list: if false;
      allow create: if isValidId(userId) && isOwner(userId)
        && isValidUserBudgetProfile(incoming(), userId)
        && incoming().createdAt == request.time
        && incoming().updatedAt == request.time;
      allow update: if isValidId(userId) && isOwner(userId)
        && isValidUserBudgetProfile(incoming(), userId)
        && isImmutableOwnerAndCreatedAt()
        && incoming().updatedAt == request.time
        && (
          incoming().diff(existing()).affectedKeys().hasOnly(['lang', 'updatedAt'])
          || incoming().diff(existing()).affectedKeys().hasOnly(['theme', 'updatedAt'])
          || incoming().diff(existing()).affectedKeys().hasOnly(['campus', 'updatedAt'])
          || incoming().diff(existing()).affectedKeys().hasOnly(['carryOverEnabled', 'updatedAt'])
          || incoming().diff(existing()).affectedKeys().hasOnly(['reminderPrefs', 'updatedAt'])
          || incoming().diff(existing()).affectedKeys().hasOnly(['savingsGoal', 'savedThisMonth', 'updatedAt'])
          || incoming().diff(existing()).affectedKeys().hasOnly(['displayName', 'firstName', 'campus', 'paydayDay', 'monthlyAllowance', 'carryOverEnabled', 'updatedAt'])
          || incoming().diff(existing()).affectedKeys().hasOnly(['displayName', 'firstName', 'campus', 'paydayDay', 'updatedAt'])
          || incoming().diff(existing()).affectedKeys().hasOnly(['displayName', 'firstName', 'monthlyAllowance', 'onboardingCompleted', 'updatedAt'])
          || incoming().diff(existing()).affectedKeys().hasOnly(['onboardingCompleted', 'updatedAt'])
          || incoming().diff(existing()).affectedKeys().hasOnly(['seeded', 'updatedAt'])
        );
      allow delete: if isValidId(userId) && isOwner(userId);

      match /private/{docId} {
        allow get: if isValidId(userId) && isValidId(docId) && isOwner(userId);
        allow list: if false;
        allow create: if isValidId(userId) && isValidId(docId) && isOwner(userId)
          && isValidUserPrivateInfo(incoming(), userId)
          && incoming().createdAt == request.time
          && incoming().updatedAt == request.time;
        allow update: if isValidId(userId) && isValidId(docId) && isOwner(userId)
          && isValidUserPrivateInfo(incoming(), userId)
          && isImmutableOwnerAndCreatedAt()
          && incoming().updatedAt == request.time
          && incoming().diff(existing()).affectedKeys().hasOnly(['email', 'updatedAt']);
        allow delete: if isValidId(userId) && isValidId(docId) && isOwner(userId);
      }

      match /categories/{categoryId} {
        allow get: if isValidId(userId) && isValidId(categoryId) && isOwner(userId);
        allow list: if isOwner(userId) && existing().ownerId == request.auth.uid;
        allow create: if isValidId(userId) && isValidId(categoryId) && isOwner(userId)
          && isValidCategoryBudget(incoming(), userId)
          && incoming().createdAt == request.time
          && incoming().updatedAt == request.time
          && existsAfter(/databases/$(database)/documents/users/$(userId));
        allow update: if isValidId(userId) && isValidId(categoryId) && isOwner(userId)
          && isValidCategoryBudget(incoming(), userId)
          && isImmutableOwnerAndCreatedAt()
          && incoming().updatedAt == request.time
          && incoming().diff(existing()).affectedKeys().hasOnly(['name', 'nameBm', 'icon', 'color', 'monthlyBudget', 'order', 'updatedAt']);
        allow delete: if isValidId(userId) && isValidId(categoryId) && isOwner(userId);
      }

      match /expenses/{expenseId} {
        allow get: if isValidId(userId) && isValidId(expenseId) && isOwner(userId);
        allow list: if isOwner(userId) && existing().ownerId == request.auth.uid;
        allow create: if isValidId(userId) && isValidId(expenseId) && isOwner(userId)
          && isValidExpense(incoming(), userId)
          && incoming().createdAt == request.time
          && incoming().updatedAt == request.time
          && existsAfter(/databases/$(database)/documents/users/$(userId));
        allow update: if isValidId(userId) && isValidId(expenseId) && isOwner(userId)
          && isValidExpense(incoming(), userId)
          && isImmutableOwnerAndCreatedAt()
          && incoming().updatedAt == request.time
          && incoming().diff(existing()).affectedKeys().hasOnly([
            'description', 'amount', 'category', 'paymentMethod',
            'dateLabel', 'dateMs', 'dateKey', 'monthKey', 'isToday', 'isOneOff',
            'groupTag', 'createdAtMs', 'updatedAt'
          ]);
        allow delete: if isValidId(userId) && isValidId(expenseId) && isOwner(userId);
      }

      match /incomeSources/{incomeId} {
        allow get: if isValidId(userId) && isValidId(incomeId) && isOwner(userId);
        allow list: if isOwner(userId) && existing().ownerId == request.auth.uid;
        allow create: if isValidId(userId) && isValidId(incomeId) && isOwner(userId)
          && isValidIncomeSource(incoming(), userId)
          && incoming().createdAt == request.time
          && incoming().updatedAt == request.time
          && existsAfter(/databases/$(database)/documents/users/$(userId));
        allow update: if isValidId(userId) && isValidId(incomeId) && isOwner(userId)
          && isValidIncomeSource(incoming(), userId)
          && isImmutableOwnerAndCreatedAt()
          && incoming().updatedAt == request.time
          && incoming().diff(existing()).affectedKeys().hasOnly([
            'name', 'monthlyAmount', 'sourceType', 'icon', 'isRecurring',
            'isSemesterSmoothed', 'semesterTotal', 'semesterMonths',
            'dateMs', 'dateKey', 'monthKey', 'updatedAt'
          ]);
        allow delete: if isValidId(userId) && isValidId(incomeId) && isOwner(userId);
      }

      match /commitments/{commitmentId} {
        allow get: if isValidId(userId) && isValidId(commitmentId) && isOwner(userId);
        allow list: if isOwner(userId) && existing().ownerId == request.auth.uid;
        allow create: if isValidId(userId) && isValidId(commitmentId) && isOwner(userId)
          && isValidFixedCommitment(incoming(), userId)
          && incoming().createdAt == request.time
          && incoming().updatedAt == request.time
          && existsAfter(/databases/$(database)/documents/users/$(userId));
        allow update: if isValidId(userId) && isValidId(commitmentId) && isOwner(userId)
          && isValidFixedCommitment(incoming(), userId)
          && isImmutableOwnerAndCreatedAt()
          && incoming().updatedAt == request.time
          && incoming().diff(existing()).affectedKeys().hasOnly(['name', 'amount', 'icon', 'iconColorClass', 'updatedAt']);
        allow delete: if isValidId(userId) && isValidId(commitmentId) && isOwner(userId);
      }

      match /recurring/{recurringId} {
        allow get: if isValidId(userId) && isValidId(recurringId) && isOwner(userId);
        allow list: if isOwner(userId) && existing().ownerId == request.auth.uid;
        allow create: if isValidId(userId) && isValidId(recurringId) && isOwner(userId)
          && isValidRecurringTransaction(incoming(), userId)
          && incoming().createdAt == request.time
          && incoming().updatedAt == request.time
          && existsAfter(/databases/$(database)/documents/users/$(userId));
        allow update: if isValidId(userId) && isValidId(recurringId) && isOwner(userId)
          && isValidRecurringTransaction(incoming(), userId)
          && isImmutableOwnerAndCreatedAt()
          && incoming().updatedAt == request.time
          && incoming().diff(existing()).affectedKeys().hasOnly([
            'kind', 'title', 'amount', 'category', 'paymentMethod',
            'frequency', 'dayOfMonth', 'dayOfWeek', 'nextDueDateKey', 'lastGeneratedDateKey',
            'active', 'updatedAt'
          ]);
        allow delete: if isValidId(userId) && isValidId(recurringId) && isOwner(userId);
      }

      match /savingsGoals/{goalId} {
        allow get: if isValidId(userId) && isValidId(goalId) && isOwner(userId);
        allow list: if isOwner(userId) && existing().ownerId == request.auth.uid;
        allow create: if isValidId(userId) && isValidId(goalId) && isOwner(userId)
          && isValidSavingsGoal(incoming(), userId)
          && incoming().createdAt == request.time
          && incoming().updatedAt == request.time
          && existsAfter(/databases/$(database)/documents/users/$(userId));
        allow update: if isValidId(userId) && isValidId(goalId) && isOwner(userId)
          && isValidSavingsGoal(incoming(), userId)
          && isImmutableOwnerAndCreatedAt()
          && incoming().updatedAt == request.time
          && incoming().diff(existing()).affectedKeys().hasOnly([
            'title', 'targetAmount', 'currentAmount', 'targetDateKey', 'icon', 'updatedAt'
          ]);
        allow delete: if isValidId(userId) && isValidId(goalId) && isOwner(userId);
      }

      match /groups/{groupId} {
        allow get: if isValidId(userId) && isValidId(groupId) && isOwner(userId);
        allow list: if isOwner(userId) && existing().ownerId == request.auth.uid;
        allow create: if isValidId(userId) && isValidId(groupId) && isOwner(userId)
          && isValidSplitGroup(incoming(), userId)
          && incoming().createdAt == request.time
          && incoming().updatedAt == request.time
          && existsAfter(/databases/$(database)/documents/users/$(userId));
        allow update: if isValidId(userId) && isValidId(groupId) && isOwner(userId)
          && isValidSplitGroup(incoming(), userId)
          && isImmutableOwnerAndCreatedAt()
          && incoming().updatedAt == request.time
          && incoming().diff(existing()).affectedKeys().hasOnly(['name', 'location', 'monthlyPool', 'updatedAt']);
        allow delete: if isValidId(userId) && isValidId(groupId) && isOwner(userId);

        match /members/{memberId} {
          allow get: if isValidId(userId) && isValidId(groupId) && isValidId(memberId) && isOwner(userId);
          allow list: if isOwner(userId) && existing().ownerId == request.auth.uid;
          allow create: if isValidId(userId) && isValidId(groupId) && isValidId(memberId) && isOwner(userId)
            && isValidGroupMember(incoming(), userId, groupId)
            && incoming().createdAt == request.time
            && incoming().updatedAt == request.time
            && existsAfter(/databases/$(database)/documents/users/$(userId)/groups/$(groupId));
          allow update: if isValidId(userId) && isValidId(groupId) && isValidId(memberId) && isOwner(userId)
            && isValidGroupMember(incoming(), userId, groupId)
            && isImmutableOwnerAndCreatedAt()
            && incoming().groupId == existing().groupId
            && incoming().updatedAt == request.time
            && incoming().diff(existing()).affectedKeys().hasOnly(['name', 'initials', 'phone', 'updatedAt']);
          allow delete: if isValidId(userId) && isValidId(groupId) && isValidId(memberId) && isOwner(userId);
        }

        match /bills/{billId} {
          allow get: if isValidId(userId) && isValidId(groupId) && isValidId(billId) && isOwner(userId);
          allow list: if isOwner(userId) && existing().ownerId == request.auth.uid;
          allow create: if isValidId(userId) && isValidId(groupId) && isValidId(billId) && isOwner(userId)
            && isValidGroupBill(incoming(), userId, groupId)
            && incoming().createdAt == request.time
            && incoming().updatedAt == request.time
            && existsAfter(/databases/$(database)/documents/users/$(userId)/groups/$(groupId));
          allow update: if isValidId(userId) && isValidId(groupId) && isValidId(billId) && isOwner(userId)
            && isValidGroupBill(incoming(), userId, groupId)
            && isImmutableOwnerAndCreatedAt()
            && incoming().groupId == existing().groupId
            && incoming().updatedAt == request.time
            && incoming().diff(existing()).affectedKeys().hasOnly(['title', 'dateMs', 'dateKey', 'monthKey', 'updatedAt']);
          allow delete: if isValidId(userId) && isValidId(groupId) && isValidId(billId) && isOwner(userId);
        }
      }

      match /settlements/{settlementId} {
        allow get: if isValidId(userId) && isValidId(settlementId) && isOwner(userId);
        allow list: if isOwner(userId) && existing().ownerId == request.auth.uid;
        allow create: if isValidId(userId) && isValidId(settlementId) && isOwner(userId)
          && isValidGroupSettlement(incoming(), userId)
          && incoming().createdAt == request.time
          && incoming().updatedAt == request.time
          && existsAfter(/databases/$(database)/documents/users/$(userId)/groups/$(incoming().groupId));
        allow update: if isValidId(userId) && isValidId(settlementId) && isOwner(userId)
          && isValidGroupSettlement(incoming(), userId)
          && isImmutableOwnerAndCreatedAt()
          && incoming().groupId == existing().groupId
          && incoming().updatedAt == request.time
          && existing().status != 'settled'
          && (
            (existing().status == 'action_needed'
              && incoming().status == 'pending_confirmation'
              && incoming().diff(existing()).affectedKeys().hasOnly(['status', 'paidVia', 'updatedAt']))
            || (existing().status in ['action_needed', 'pending_confirmation']
              && incoming().status == 'settled'
              && incoming().diff(existing()).affectedKeys().hasOnly(['status', 'updatedLabel', 'updatedAt']))
          );
        allow delete: if isValidId(userId) && isValidId(settlementId) && isOwner(userId);
      }

      match /aiInsights/{insightId} {
        allow get: if isValidId(userId) && isValidId(insightId) && isOwner(userId);
        allow list: if isOwner(userId) && existing().ownerId == request.auth.uid;
        allow create: if isValidId(userId) && isValidId(insightId) && isOwner(userId)
          && isValidAiInsightTip(incoming(), userId)
          && incoming().createdAt == request.time
          && incoming().updatedAt == request.time
          && existsAfter(/databases/$(database)/documents/users/$(userId));
        allow update: if isValidId(userId) && isValidId(insightId) && isOwner(userId)
          && isValidAiInsightTip(incoming(), userId)
          && isImmutableOwnerAndCreatedAt()
          && incoming().updatedAt == request.time
          && incoming().diff(existing()).affectedKeys().hasOnly(['icon', 'badge', 'badgeTone', 'title', 'description', 'order', 'updatedAt']);
        allow delete: if isValidId(userId) && isValidId(insightId) && isOwner(userId);
      }
    }
  }
}
````

### FILE: index.html

````html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>SiswaBajet — Calm Campus Budgeting</title>
    <meta name="description" content="Calm Malaysian campus budgeting, daily safe-to-spend tracking, housemate split-bill math, and AI spending insights." />
    <meta name="theme-color" content="#00685f" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="SiswaBajet" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="icon" type="image/svg+xml" href="/icon.svg" />
    <meta property="og:title" content="SiswaBajet — Calm Campus Budgeting" />
    <meta property="og:description" content="Calm Malaysian campus budgeting, daily safe-to-spend tracking, housemate split-bill math, and AI spending insights." />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
    <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap" rel="stylesheet" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
````

### FILE: metadata.json

````json
{
  "name": "SiswaBajet",
  "description": "Calm Malaysian campus budgeting, daily safe-to-spend tracking, housemate split-bill math, and AI spending insights.",
  "requestFramePermissions": [],
  "majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]
}
````

### FILE: package.json

````json
{
  "name": "react-example",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx server.ts",
    "start": "tsx server.ts",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js",
    "lint": "tsc --noEmit",
    "test": "vitest run"
  },
  "dependencies": {
    "@firebase/eslint-plugin-security-rules": "^0.0.2",
    "@google/genai": "^3.7.0",
    "@tailwindcss/vite": "^4.3.3",
    "@vitejs/plugin-react": "^6.1.1",
    "dotenv": "^17.2.3",
    "eslint": "^10.16.0",
    "express": "^4.21.2",
    "firebase": "^13.4.0",
    "jose": "^6.3.0",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "vite": "^8.3.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^22.14.0",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "autoprefixer": "^10.4.21",
    "esbuild": "^0.28.0",
    "tailwindcss": "^4.3.3",
    "tsx": "^4.21.0",
    "typescript": "^7.0.2",
    "vite-plugin-pwa": "^2.0.0",
    "vitest": "^5.1.2"
  }
}
````

### FILE: public/icon.svg

````svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#00685f" />
      <stop offset="100%" stop-color="#008378" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)" />
  <rect x="112" y="148" width="288" height="216" rx="36" fill="#ffffff" fill-opacity="0.16" stroke="#89f5e7" stroke-width="14" />
  <rect x="284" y="218" width="128" height="76" rx="22" fill="#89f5e7" />
  <circle cx="326" cy="256" r="14" fill="#005049" />
  <text x="150" y="276" fill="#ffffff" font-family="system-ui, sans-serif" font-size="78" font-weight="800">RM</text>
</svg>
````

### FILE: security_spec.md

````md
# SiswaBajet Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership & Email Verification**: Every document under `/users/{userId}` and its subcollections belongs exclusively to `userId` (`ownerId == userId == request.auth.uid`), and writes/reads require `request.auth.token.email_verified == true`.
2. **PII Isolation**: Student email is stored separately in `/users/{userId}/private/{docId}` and never exposed to any other user.
3. **Master Gate Relational Integrity**:
   - Subcollection writes under `/users/{userId}/groups/{groupId}/members/{memberId}` verify the parent `/users/{userId}/groups/{groupId}` exists via `exists()` (or `existsAfter()` when seeding in an atomic batch).
   - Settlements under `/users/{userId}/settlements/{settlementId}` verify the referenced `groupId` exists under `/users/{userId}/groups/{groupId}`.
4. **Terminal State Locking**: Once a `GroupSettlement` reaches `status == 'settled'`, no subsequent updates are allowed.
5. **Temporal Integrity & Immortality**: `createdAt == request.time` on creation, `createdAt` and `ownerId` are immutable on update, and `updatedAt == request.time` on both create and update.
6. **Strict Keys & Bounds**: Every string field enforces `.size() <= max`, every number enforces realistic bounds, and every create/update checks exact allowed keys.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `request.auth == null` reading `/users/uid1/expenses/exp1`.
2. **Cross-Tenant Read**: `uid2` attempting to read `/users/uid1/private/info`.
3. **Unverified Email Write**: `uid1` with `email_verified: false` creating `/users/uid1/expenses/exp1`.
4. **Identity Spoofing on Create**: `uid1` creating `/users/uid1/expenses/exp1` with `ownerId: "uid2"`.
5. **Shadow / Ghost Field Injection**: `uid1` creating `/users/uid1` with extra field `isAdmin: true`.
6. **ID Poisoning**: `uid1` creating `/users/uid1/expenses/bad$id..with..slashes` or >128 chars.
7. **Client Timestamp Spoofing**: `uid1` creating an expense with `createdAt` in the past instead of `request.time`.
8. **Immutable Field Mutation**: `uid1` updating `/users/uid1/expenses/exp1` and altering `createdAt` or `ownerId`.
9. **Orphaned Group Member**: `uid1` creating `/users/uid1/groups/nonexistent/members/m1` where parent group does not exist.
10. **Orphaned Settlement**: `uid1` creating `/users/uid1/settlements/s1` referencing a nonexistent `groupId`.
11. **Terminal State Bypass**: `uid1` updating a settlement whose `existing().status == 'settled'` back to `'action_needed'`.
12. **Resource Exhaustion (1MB String)**: `uid1` writing a 2,000-character `description` on an expense (`> 120` chars).
````

### FILE: tsconfig.json

````json
{
  "compilerOptions": {
    "target": "ES2022",
    "experimentalDecorators": true,
    "useDefineForClassFields": false,
    "module": "ESNext",
    "types": ["vite/client", "vite-plugin-pwa/client"],
    "lib": [
      "ES2022",
      "DOM",
      "DOM.Iterable"
    ],
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "moduleDetection": "force",
    "allowJs": true,
    "jsx": "react-jsx",
    "paths": {
      "@/*": [
        "./*"
      ]
    },
    "allowImportingTsExtensions": true,
    "noEmit": true
  },
  "exclude": ["dist"]
}
````

### FILE: vercel.json

````json
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "functions": {
    "api/**/*.ts": {
      "maxDuration": 30
    }
  },
  "rewrites": [
    {
      "source": "/((?!api/|assets/|.*\\..*).*)",
      "destination": "/index.html"
    }
  ]
}
````

### FILE: vite.config.ts

````ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'apple-touch-icon.png',
          'icon.svg',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'SiswaBajet — Campus Budget Tracker',
          short_name: 'SiswaBajet',
          description:
            'Daily safe-to-spend budgeting, expense tracking, savings goals, and split-bills for Malaysian students.',
          theme_color: '#00685f',
          background_color: '#f8f9ff',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
````

### FILE: vitest.config.ts

````ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
  },
});
````

### FILE: api/ai/[action].ts

````ts
/**
 * Single AI endpoint for SiswaBajet: /api/ai/chat, /api/ai/insights, /api/ai/scan-receipt
 *
 * - Works on Vercel (file-based dynamic route) AND in server.ts (Express adapter),
 *   so there is only ONE implementation to maintain.
 * - Every request must carry a valid Firebase ID token (Authorization: Bearer <token>).
 *   Tokens are verified against Google's public keys, so no service account is needed.
 * - Per-user rate limiting + strict input validation protect the Gemini quota.
 */
import { GoogleGenAI, Type } from '@google/genai';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

export interface AiRequest {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
  [Symbol.asyncIterator]?: () => AsyncIterator<Uint8Array | string>;
}

export interface AiResponse {
  setHeader?: (name: string, value: string) => void;
  status: (code: number) => AiResponse;
  json: (data: unknown) => void;
  end: (chunk?: string) => void;
}

export type AiAction = 'chat' | 'insights' | 'scan-receipt';

export interface AiDeps {
  verifyToken: (token: string) => Promise<{ uid: string }>;
  getClient: () => GoogleGenAI;
  now: () => number;
}

// Read lazily so values from .env (loaded by dotenv in server.ts) are always picked up.
const getProjectId = () =>
  process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'tactical-smile-ng33w';

const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

const getModel = () => process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

const RATE_LIMITS: Record<AiAction, { max: number; windowMs: number }> = {
  chat: { max: 40, windowMs: 60 * 60 * 1000 },
  insights: { max: 12, windowMs: 60 * 60 * 1000 },
  'scan-receipt': { max: 20, windowMs: 60 * 60 * 1000 },
};

const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_ITEMS = 6;
const MAX_HISTORY_ITEM_CHARS = 1000;
const MAX_CONTEXT_CHARS = 20_000;
// Vercel rejects request bodies above ~4.5 MB, so cap the base64 payload just under that.
const MAX_IMAGE_BASE64_CHARS = 4_400_000;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

let defaultJwks: JWTVerifyGetKey | null = null;

export async function verifyFirebaseIdToken(
  token: string,
  keyResolver?: JWTVerifyGetKey,
  projectId: string = getProjectId(),
): Promise<{ uid: string }> {
  if (!keyResolver) {
    defaultJwks ??= createRemoteJWKSet(new URL(GOOGLE_JWKS_URL));
  }
  const { payload } = await jwtVerify(token, keyResolver ?? (defaultJwks as JWTVerifyGetKey), {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
    algorithms: ['RS256'],
  });
  if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
    throw new Error('Token has no subject.');
  }
  return { uid: payload.sub };
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new ConfigError(
      'GEMINI_API_KEY is not configured. Add it in your Vercel/AI Studio environment variables.',
    );
  }
  return new GoogleGenAI({ apiKey });
}

class ConfigError extends Error {}
class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// ---------------- Rate limiting (best-effort, per server instance) ----------------

const hits = new Map<string, number[]>();

function checkRateLimit(uid: string, action: AiAction, nowMs: number): number {
  const { max, windowMs } = RATE_LIMITS[action];
  const key = `${uid}:${action}`;
  const recent = (hits.get(key) ?? []).filter((t) => nowMs - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return Math.max(1, Math.ceil((windowMs - (nowMs - recent[0])) / 1000));
  }
  recent.push(nowMs);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) {
      if (v.every((t) => nowMs - t >= 60 * 60 * 1000)) hits.delete(k);
    }
  }
  return 0;
}

export function resetRateLimitsForTests(): void {
  hits.clear();
}

// ---------------- Helpers ----------------

async function readJsonBody(req: AiRequest): Promise<Record<string, unknown>> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body) as Record<string, unknown>;
      } catch {
        return {};
      }
    }
    if (typeof Buffer !== 'undefined' && Buffer.isBuffer(req.body)) {
      try {
        return JSON.parse(req.body.toString('utf8')) as Record<string, unknown>;
      } catch {
        return {};
      }
    }
    if (typeof req.body === 'object') {
      return req.body as Record<string, unknown>;
    }
  }
  if (typeof req[Symbol.asyncIterator] === 'function') {
    const chunks: Uint8Array[] = [];
    for await (const chunk of req as unknown as AsyncIterable<Uint8Array | string>) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
    }
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (!raw) return {};
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return {};
}

function getAction(req: AiRequest): string {
  const q = req.query?.action;
  if (typeof q === 'string' && q) return q;
  if (Array.isArray(q) && q[0]) return q[0];
  const path = (req.url ?? '').split('?')[0];
  return path.split('/').filter(Boolean).pop() ?? '';
}

function getBearerToken(req: AiRequest): string | null {
  const raw = req.headers['authorization'] ?? req.headers['Authorization'];
  const header = Array.isArray(raw) ? raw[0] : raw;
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1] : null;
}

function asLang(value: unknown): 'en' | 'bm' {
  return value === 'bm' ? 'bm' : 'en';
}

function asContextObject(value: unknown): Record<string, unknown> {
  if (value === undefined || value === null) return {};
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'Invalid context.');
  }
  if (JSON.stringify(value).length > MAX_CONTEXT_CHARS) {
    throw new HttpError(413, 'Context is too large.');
  }
  return value as Record<string, unknown>;
}

// ---------------- Action handlers ----------------

async function runChat(ai: GoogleGenAI, body: Record<string, unknown>) {
  const message = body.message;
  if (typeof message !== 'string' || !message.trim()) {
    throw new HttpError(400, 'Message is required.');
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    throw new HttpError(400, `Message is too long (max ${MAX_MESSAGE_CHARS} characters).`);
  }
  const lang = asLang(body.lang);
  const context = asContextObject(body.context);
  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const historyText = rawHistory
    .slice(-MAX_HISTORY_ITEMS)
    .filter(
      (m): m is { role: string; text: string } =>
        typeof m === 'object' &&
        m !== null &&
        typeof (m as { text?: unknown }).text === 'string' &&
        typeof (m as { role?: unknown }).role === 'string',
    )
    .map(
      (m) =>
        `${m.role === 'user' ? 'Student' : 'SiswaBajet AI'}: ${m.text.slice(0, MAX_HISTORY_ITEM_CHARS)}`,
    )
    .join('\n');

  const languageRule =
    lang === 'bm'
      ? 'Reply naturally in Bahasa Melayu (friendly student tone).'
      : 'Reply naturally in clear English (friendly Malaysian campus tone).';

  const response = await ai.models.generateContent({
    model: getModel(),
    contents: `Student Financial Snapshot:\n${JSON.stringify(context, null, 2)}\n\nRecent Conversation:\n${historyText || 'None'}\n\nStudent Question: ${message}`,
    config: {
      systemInstruction: `You are SiswaBajet AI, a calm and practical campus budgeting assistant for Malaysian university students. ${languageRule} Always ground your advice in the student's actual RM numbers, safe-to-spend balance, commitments, and housemate group splits. Keep answers concise (3-5 sentences or short bullet points) and encouraging. Only discuss budgeting and student finance; politely decline unrelated requests.`,
    },
  });

  return { reply: response.text?.trim() || 'Unable to generate a response right now.' };
}

async function runInsights(ai: GoogleGenAI, body: Record<string, unknown>) {
  const lang = asLang(body.lang);
  const summary = asContextObject(body.summary);
  const languageLabel =
    lang === 'bm'
      ? 'Bahasa Melayu (with natural Malaysian campus terms)'
      : 'English (with light natural Malaysian campus context)';

  const response = await ai.models.generateContent({
    model: getModel(),
    contents: `Generate exactly 3 practical, encouraging, and concrete campus budget insights for a Malaysian university student based on this live monthly financial snapshot:
${JSON.stringify(summary, null, 2)}

Requirements:
- Write in ${languageLabel}.
- Be specific to the numbers provided (use RM amounts).
- Keep each title under 45 characters and each description under 140 characters.
- Choose an appropriate Material Symbol icon from: skillet, directions_car, savings, restaurant, shopping_cart, bolt, receipt_long, school.
- badgeTone must be one of: "success", "warning", "primary".
- badge should be a concise metric label like "+RM 65/mo", "+18%", or "RM 100 Goal".`,
    config: {
      systemInstruction:
        'You are SiswaBajet AI, a calm, judgment-free personal finance mentor for Malaysian university students (UiTM, UM, UTM, UKM). Give realistic, actionable Malaysian campus advice.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            icon: { type: Type.STRING },
            badge: { type: Type.STRING },
            badgeTone: { type: Type.STRING },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
          },
          required: ['icon', 'badge', 'badgeTone', 'title', 'description'],
        },
      },
    },
  });

  let tips: unknown;
  try {
    tips = JSON.parse((response.text ?? '[]').trim());
  } catch {
    throw new HttpError(502, 'The AI returned an unreadable answer. Please try again.');
  }
  return { tips: Array.isArray(tips) ? tips.slice(0, 3) : [] };
}

async function runScanReceipt(ai: GoogleGenAI, body: Record<string, unknown>) {
  const imageBase64 = body.imageBase64;
  if (typeof imageBase64 !== 'string' || !imageBase64) {
    throw new HttpError(400, 'Receipt image data is required.');
  }
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'image/jpeg';
  if (!ALLOWED_IMAGE_TYPES.includes(mimeType)) {
    throw new HttpError(400, 'Unsupported image type. Use JPEG, PNG, or WebP.');
  }
  const lang = asLang(body.lang);
  const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
  if (!cleanBase64 || cleanBase64.length > MAX_IMAGE_BASE64_CHARS) {
    throw new HttpError(413, 'Image is too large. Please use a smaller photo.');
  }

  const response = await ai.models.generateContent({
    model: getModel(),
    contents: {
      parts: [
        { inlineData: { mimeType, data: cleanBase64 } },
        {
          text: `Extract the Malaysian receipt details in JSON format. Use language=${lang} for notes.
Categorize strictly into one of: "Food & Drink", "Groceries", "Transport", "Utilities".
Detect paymentMethod if visible ("DuitNow QR", "TNG eWallet", "Cash", or "Debit Card"), defaulting to "DuitNow QR".
Extract subtotal, serviceCharge (10% if listed else 0), sst (6% if listed else 0), and total in RM.`,
        },
      ],
    },
    config: {
      systemInstruction:
        'You are a precise Malaysian receipt OCR parser. Extract merchant name, individual line items, subtotal, SST (6%), Service Charge (10%), and grand total in MYR.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          merchant: { type: Type.STRING },
          category: { type: Type.STRING },
          paymentMethod: { type: Type.STRING },
          subtotal: { type: Type.NUMBER },
          serviceCharge: { type: Type.NUMBER },
          sst: { type: Type.NUMBER },
          total: { type: Type.NUMBER },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: { name: { type: Type.STRING }, amount: { type: Type.NUMBER } },
              required: ['name', 'amount'],
            },
          },
          notes: { type: Type.STRING },
        },
        required: [
          'merchant',
          'category',
          'paymentMethod',
          'subtotal',
          'serviceCharge',
          'sst',
          'total',
          'items',
        ],
      },
    },
  });

  try {
    return { receipt: JSON.parse((response.text ?? '{}').trim()) };
  } catch {
    throw new HttpError(502, 'Could not read the receipt. Please try a clearer photo.');
  }
}

// ---------------- Handler factory ----------------

export function createAiHandler(deps: AiDeps) {
  return async function handler(req: AiRequest, res: AiResponse): Promise<void> {
    res.setHeader?.('Content-Type', 'application/json');
    res.setHeader?.('Cache-Control', 'no-store');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }

    const action = getAction(req);
    if (action !== 'chat' && action !== 'insights' && action !== 'scan-receipt') {
      res.status(404).json({ error: 'Unknown AI endpoint.' });
      return;
    }

    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Please sign in to use AI features.' });
      return;
    }

    let uid: string;
    try {
      ({ uid } = await deps.verifyToken(token));
    } catch {
      res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
      return;
    }

    const retryAfter = checkRateLimit(uid, action, deps.now());
    if (retryAfter > 0) {
      res.setHeader?.('Retry-After', String(retryAfter));
      res.status(429).json({
        error: `Too many AI requests. Please try again in ${Math.ceil(retryAfter / 60)} minute(s).`,
      });
      return;
    }

    try {
      const ai = deps.getClient();
      const body = await readJsonBody(req);
      const result =
        action === 'chat'
          ? await runChat(ai, body)
          : action === 'insights'
            ? await runInsights(ai, body)
            : await runScanReceipt(ai, body);
      res.status(200).json(result);
    } catch (err) {
      if (err instanceof HttpError) {
        res.status(err.status).json({ error: err.message });
      } else if (err instanceof ConfigError) {
        res.status(503).json({ error: err.message });
      } else {
        console.error(`[ai/${action}]`, err);
        res.status(500).json({ error: 'AI service error. Please try again in a moment.' });
      }
    }
  };
}

const handler = createAiHandler({
  verifyToken: (token) => verifyFirebaseIdToken(token),
  getClient: createGeminiClient,
  now: () => Date.now(),
});

export default handler;
````

### FILE: server.ts

````ts
import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import aiHandler, { type AiRequest, type AiResponse } from './api/ai/[action].ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // One shared, authenticated AI handler (same code that runs on Vercel).
  app.all('/api/ai/:action', (req, res) => {
    void aiHandler(req as unknown as AiRequest, res as unknown as AiResponse);
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SiswaBajet server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
````

### FILE: src/App.tsx

````tsx
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { deleteUser, onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { aiPost } from './aiClient';
import { AiAssistantModal } from './components/AiAssistantModal';
import { AppShell } from './components/AppShell';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { ExpensesView } from './components/ExpensesView';
import { OnboardingModal } from './components/OnboardingModal';
import { QuickAddModal } from './components/QuickAddModal';
import { ReceiptScannerModal } from './components/ReceiptScannerModal';
import type { SplitBillDraft } from './components/SplitBillWizard';
import { auth, consumePendingSignupName } from './firebase';
import {
  bootstrapUserFirestore,
  fsAddExpense,
  fsAddGroupMember,
  fsAddIncomeSource,
  fsCreateGroup,
  fsCreateGroupBillAndSettlements,
  fsDeleteAllAccountData,
  fsDeleteCategory,
  fsDeleteExpense,
  fsDeleteGroupAndAllData,
  fsDeleteIncomeSource,
  fsDeleteRecurring,
  fsDeleteSavingsGoal,
  fsProcessDueRecurringTransactions,
  fsReplaceCommitments,
  fsRestoreGroupData,
  fsSaveAiInsights,
  fsSaveCategory,
  fsSaveRecurring,
  fsSaveSavingsGoal,
  fsUpdateExpense,
  fsUpdateSettlementStatus,
  fsUpdateUserFields,
  subscribeUserBudgetData,
} from './firebaseSync';
import { t } from './i18n';
import {
  computeAppAlerts,
  computeMetrics,
  EMPTY_STATE,
  formatRM,
  getMalaysiaDateParts,
  loadLocalPrefs,
  msUntilNextMalaysiaMidnight,
  saveLocalPrefs,
  shiftMonthKey,
} from './store';
import type {
  AppState,
  CategoryBudget,
  Expense,
  ExpenseCategory,
  FixedCommitment,
  GroupBill,
  GroupSettlement,
  Housemate,
  IncomeSource,
  IncomeSourceType,
  Language,
  NavTab,
  PaymentMethod,
  RecurringTransaction,
  ReminderPreferences,
  SavingsGoal,
  SplitGroup,
} from './types';

const BudgetPlanView = lazy(() =>
  import('./components/BudgetPlanView').then((m) => ({
    default: m.BudgetPlanView,
  })),
);
const InsightsView = lazy(() =>
  import('./components/InsightsView').then((m) => ({
    default: m.InsightsView,
  })),
);
const GroupsView = lazy(() =>
  import('./components/GroupsView').then((m) => ({ default: m.GroupsView })),
);

interface UndoActionState {
  id: number;
  message: string;
  undo: () => Promise<void> | void;
}

export default function App() {
  const initialPrefs = loadLocalPrefs();
  const [state, setState] = useState<AppState>(() => ({
    ...EMPTY_STATE,
    lang: initialPrefs.lang,
    user: {
      ...EMPTY_STATE.user,
      theme: initialPrefs.theme,
    },
  }));

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);

  const [now, setNow] = useState<Date>(() => new Date());
  const todayParts = useMemo(() => getMalaysiaDateParts(now), [now]);
  const todayMonthKeyRef = useRef<string>(getMalaysiaDateParts().monthKey);
  const showToastRef = useRef<(msg: string) => void>(() => {});
  const langRef = useRef<Language>(initialPrefs.lang);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(
    () => getMalaysiaDateParts().monthKey,
  );

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const [splitWizardOpen, setSplitWizardOpen] = useState(false);
  const [splitWizardDraft, setSplitWizardDraft] = useState<SplitBillDraft | null>(null);
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [undoSnackbar, setUndoSnackbar] = useState<UndoActionState | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  if (firestoreError) {
    throw firestoreError;
  }

  // Keep "today" correct: re-check when the app wakes up (phones suspend timers while asleep),
  // on window focus, and every minute, plus an exact timer for Malaysia midnight.
  useEffect(() => {
    let midnightTimer: number | null = null;

    const syncNow = () => {
      const next = new Date();
      setNow((prev) => {
        const prevParts = getMalaysiaDateParts(prev);
        const nextParts = getMalaysiaDateParts(next);
        // Only replace state when the Malaysian calendar day actually changed.
        if (prevParts.dateKey === nextParts.dateKey) return prev;
        return next;
      });
      const nextMonthKey = getMalaysiaDateParts(next).monthKey;
      setSelectedMonthKey((current) => {
        const prevMonthKey = todayMonthKeyRef.current;
        todayMonthKeyRef.current = nextMonthKey;
        // If the user was viewing the "current" month, follow it into the new month.
        return current === prevMonthKey && nextMonthKey !== prevMonthKey ? nextMonthKey : current;
      });
    };

    const scheduleMidnightRefresh = () => {
      midnightTimer = window.setTimeout(() => {
        syncNow();
        scheduleMidnightRefresh();
      }, msUntilNextMalaysiaMidnight(new Date()));
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') syncNow();
    };

    scheduleMidnightRefresh();
    const interval = window.setInterval(syncNow, 60_000);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', syncNow);
    window.addEventListener('online', syncNow);
    return () => {
      if (midnightTimer) window.clearTimeout(midnightTimer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', syncNow);
      window.removeEventListener('online', syncNow);
    };
  }, []);

  // Sync dark mode class on <html> and save local preferences
  useEffect(() => {
    const root = document.documentElement;
    if (state.user.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveLocalPrefs(state.lang, state.user.theme);
  }, [state.lang, state.user.theme]);

  // Firebase Auth listener
  const [resolvedDisplayName, setResolvedDisplayName] = useState<string | null>(null);
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        const pendingName = consumePendingSignupName();
        const displayName = pendingName || fbUser.displayName || 'Siswa User';
        const firstName = displayName.split(' ')[0] || 'Siswa';
        setResolvedDisplayName(displayName);
        setOnboardingDismissed(false);
        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          profileLoaded: false,
          user: {
            ...prev.user,
            name: displayName,
            firstName,
            email: fbUser.email || prev.user.email,
            isGuest: false,
          },
        }));
      } else {
        setResolvedDisplayName(null);
        setState((prev) => ({
          ...EMPTY_STATE,
          lang: prev.lang,
          user: { ...EMPTY_STATE.user, theme: prev.user.theme },
          isAuthenticated: false,
          profileLoaded: false,
        }));
        setActiveTab('dashboard');
      }
    });
    return unsubscribe;
  }, []);

  // Bootstrap and subscribe to Cloud Firestore
  const firebaseUid = firebaseUser?.uid ?? null;
  useEffect(() => {
    if (!authReady || !firebaseUid || !firebaseUser) return;

    let cancelled = false;
    let unsubFirestore: (() => void) | null = null;

    void bootstrapUserFirestore(
      firebaseUid,
      {
        displayName: resolvedDisplayName || firebaseUser.displayName,
        email: firebaseUser.email,
      },
      state.lang,
      state.user.theme,
    )
      .then(() => {
        if (cancelled) return;
        unsubFirestore = subscribeUserBudgetData(firebaseUid, {
          onProfile: (profile) => {
            setState((prev) => ({
              ...prev,
              profileLoaded: true,
              lang: profile.lang,
              savingsGoal: profile.savingsGoal,
              savedThisMonth: profile.savedThisMonth,
              user: {
                ...prev.user,
                name: profile.name ?? prev.user.name,
                firstName: profile.firstName ?? prev.user.firstName,
                campus: profile.campus ?? prev.user.campus,
                paydayDay: profile.paydayDay ?? prev.user.paydayDay,
                monthlyAllowance: profile.monthlyAllowance ?? prev.user.monthlyAllowance,
                carryOverEnabled: profile.carryOverEnabled ?? prev.user.carryOverEnabled,
                onboardingCompleted: profile.onboardingCompleted ?? prev.user.onboardingCompleted,
                theme: profile.theme ?? prev.user.theme,
                reminderPrefs: profile.reminderPrefs ?? prev.user.reminderPrefs,
                isGuest: false,
              },
            }));
          },
          onPrivateInfo: (email) => {
            if (!email) return;
            setState((prev) => ({
              ...prev,
              user: { ...prev.user, email },
            }));
          },
          onCategories: (categories) => {
            setState((prev) => ({ ...prev, categories }));
          },
          onExpenses: (expenses) => {
            setState((prev) => ({ ...prev, expenses }));
          },
          onIncomeSources: (incomeSources) => {
            setState((prev) => ({ ...prev, incomeSources }));
          },
          onCommitments: (commitments) => {
            setState((prev) => ({ ...prev, commitments }));
          },
          onRecurring: (recurringItems) => {
            setState((prev) => ({ ...prev, recurringItems }));
          },
          onSavingsGoals: (savingsGoals) => {
            setState((prev) => ({ ...prev, savingsGoals }));
          },
          onGroupsAndBills: (groups, groupBills) => {
            setState((prev) => ({
              ...prev,
              groups,
              groupBills,
              activeGroupId: groups.some((g) => g.id === prev.activeGroupId)
                ? prev.activeGroupId
                : (groups[0]?.id ?? ''),
            }));
          },
          onSettlements: (settlements) => {
            setState((prev) => ({ ...prev, settlements }));
          },
          onAiInsights: (aiTips) => {
            setState((prev) => ({ ...prev, aiTips }));
          },
          onFatalError: (err) => {
            setFirestoreError(err);
          },
          onLimitReached: () => {
            showToastRef.current(
              langRef.current === 'bm'
                ? 'Had rekod dicapai. Eksport CSV dan padam rekod lama untuk terus guna dengan tepat.'
                : 'Record limit reached. Export a CSV and delete old records to keep totals accurate.',
            );
          },
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      cancelled = true;
      if (unsubFirestore) unsubFirestore();
    };
  }, [authReady, firebaseUid]);

  // Auto-process due recurring transactions
  useEffect(() => {
    if (!firebaseUid || !state.profileLoaded || state.recurringItems.length === 0) return;
    void fsProcessDueRecurringTransactions(
      firebaseUid,
      state.recurringItems,
      state.lang,
      todayParts.dateKey,
    ).catch((err) => {
      console.error('Recurring processing failed:', err);
    });
  }, [firebaseUid, state.profileLoaded, state.recurringItems, state.lang, todayParts.dateKey]);

  const metrics = useMemo(
    () => computeMetrics(state, selectedMonthKey, now),
    [state, selectedMonthKey, now],
  );
  const alerts = useMemo(
    () => computeAppAlerts(state, metrics, state.lang, now),
    [state, metrics, now],
  );
  const activeGroup = useMemo(
    () => state.groups.find((g) => g.id === state.activeGroupId) ?? state.groups[0],
    [state.groups, state.activeGroupId],
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  showToastRef.current = showToast;
  langRef.current = state.lang;

  const showUndoSnackbar = (message: string, undo: () => Promise<void> | void) => {
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
    const id = Date.now();
    setUndoSnackbar({ id, message, undo });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoSnackbar((prev) => (prev?.id === id ? null : prev));
    }, 5000);
  };

  const toggleLanguage = () => {
    const nextLang = state.lang === 'en' ? 'bm' : 'en';
    setState((prev) => ({ ...prev, lang: nextLang }));
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, { lang: nextLang }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const toggleTheme = () => {
    const nextTheme = state.user.theme === 'dark' ? 'light' : 'dark';
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, theme: nextTheme },
    }));
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, { theme: nextTheme }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  // Onboarding
  const showOnboarding =
    state.profileLoaded &&
    !state.user.onboardingCompleted &&
    !onboardingDismissed &&
    state.incomeSources.length === 0 &&
    state.expenses.length === 0;

  const handleCompleteOnboarding = async (payload: {
    name: string;
    monthlyAllowance: number;
    sources: IncomeSourceType[];
  }) => {
    const firstName = payload.name.split(/\s+/)[0] || 'Siswa';
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        name: payload.name,
        firstName,
        monthlyAllowance: payload.monthlyAllowance,
        onboardingCompleted: true,
      },
    }));
    if (firebaseUid) {
      await fsUpdateUserFields(firebaseUid, {
        displayName: payload.name,
        firstName,
        monthlyAllowance: payload.monthlyAllowance,
        onboardingCompleted: true,
      });
      const labelMap: Record<IncomeSourceType, string> = {
        ptptn: 'PTPTN',
        jpa: 'JPA Scholarship',
        mara: 'MARA',
        allowance: state.lang === 'bm' ? 'Elaun Keluarga' : 'Family Allowance',
        part_time: state.lang === 'bm' ? 'Kerja Sambilan' : 'Part-time',
        other: state.lang === 'bm' ? 'Lain-lain' : 'Other',
      };
      const primarySource = payload.sources[0] || 'allowance';
      const newSrc: IncomeSource = {
        id: `inc-${Date.now()}`,
        name: payload.sources.map((s) => labelMap[s]).join(' + '),
        monthlyAmount: payload.monthlyAllowance,
        sourceType: primarySource,
        icon: 'payments',
        isRecurring: true,
        dateMs: Date.now(),
        dateKey: todayParts.dateKey,
        monthKey: 'recurring',
      };
      await fsAddIncomeSource(firebaseUid, newSrc);
    }
    showToast(state.lang === 'bm' ? 'Tetapan bajet disimpan!' : 'Budget setup saved!');
  };

  const handleSkipOnboarding = async () => {
    setOnboardingDismissed(true);
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, onboardingCompleted: true },
    }));
    if (firebaseUid) {
      await fsUpdateUserFields(firebaseUid, { onboardingCompleted: true });
    }
  };

  // Expense CRUD + 5-second Undo on Delete
  const handleSaveExpense = (
    payload: {
      amount: number;
      category: ExpenseCategory;
      paymentMethod: PaymentMethod;
      description: string;
      dateKey: string;
      dateMs: number;
      monthKey: string;
      dateLabel: string;
      isOneOff: boolean;
    },
    editingId?: string,
  ) => {
    if (editingId) {
      const existing = state.expenses.find((e) => e.id === editingId);
      if (!existing) return;
      const updated: Expense = {
        ...existing,
        ...payload,
        isToday: payload.dateKey === todayParts.dateKey,
      };
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === editingId ? updated : e)),
      }));
      if (firebaseUid) {
        void fsUpdateExpense(firebaseUid, updated).catch((err) =>
          setFirestoreError(err instanceof Error ? err : new Error(String(err))),
        );
      }
      showToast(
        state.lang === 'bm'
          ? `Dikemaskini ${formatRM(payload.amount)}`
          : `Updated ${formatRM(payload.amount)}`,
      );
    } else {
      const newExpense: Expense = {
        id: `exp-${Date.now()}`,
        description: payload.description,
        amount: payload.amount,
        category: payload.category,
        paymentMethod: payload.paymentMethod,
        dateLabel: payload.dateLabel,
        dateMs: payload.dateMs,
        dateKey: payload.dateKey,
        monthKey: payload.monthKey,
        isToday: payload.dateKey === todayParts.dateKey,
        isOneOff: payload.isOneOff,
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        expenses: [newExpense, ...prev.expenses],
      }));
      if (firebaseUid) {
        void fsAddExpense(firebaseUid, newExpense).catch((err) =>
          setFirestoreError(err instanceof Error ? err : new Error(String(err))),
        );
      }
      showToast(
        state.lang === 'en'
          ? `Added ${formatRM(payload.amount)} · ${payload.description}`
          : `Ditambah ${formatRM(payload.amount)} · ${payload.description}`,
      );
    }
  };

  const handleDeleteExpenseWithUndo = (exp: Expense) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== exp.id),
    }));
    if (firebaseUid) {
      void fsDeleteExpense(firebaseUid, exp.id).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showUndoSnackbar(
      state.lang === 'bm'
        ? `Perbelanjaan "${exp.description}" dipadam`
        : `Deleted "${exp.description}"`,
      async () => {
        setState((prev) => ({
          ...prev,
          expenses: [exp, ...prev.expenses].sort((a, b) => b.dateMs - a.dateMs),
        }));
        if (firebaseUid) {
          await fsAddExpense(firebaseUid, exp);
        }
      },
    );
  };

  // Group CRUD + Bug #1 atomic delete + 5-second undo
  const handleCreateGroup = (group: SplitGroup) => {
    setState((prev) => ({
      ...prev,
      groups: [...prev.groups, group],
      activeGroupId: group.id,
    }));
    if (firebaseUid) {
      void fsCreateGroup(firebaseUid, group).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(
      state.lang === 'en' ? `Group "${group.name}" created!` : `Kumpulan "${group.name}" dicipta!`,
    );
  };

  const handleDeleteGroup = async (groupId: string) => {
    const groupSnapshot = state.groups.find((g) => g.id === groupId);
    if (!groupSnapshot) return;
    const billsSnapshot = state.groupBills.filter((b) => b.groupId === groupId);
    const settlementsSnapshot = state.settlements.filter((s) => s.groupId === groupId);

    // Delete in Firestore first so permission or network failures surface cleanly
    if (firebaseUid) {
      await fsDeleteGroupAndAllData(firebaseUid, groupId);
    }

    // Update UI immediately: remove group, bills, settlements, and reset active group / wizard
    setSplitWizardOpen(false);
    setSplitWizardDraft(null);
    setState((prev) => {
      const remainingGroups = prev.groups.filter((g) => g.id !== groupId);
      return {
        ...prev,
        groups: remainingGroups,
        groupBills: prev.groupBills.filter((b) => b.groupId !== groupId),
        settlements: prev.settlements.filter((s) => s.groupId !== groupId),
        activeGroupId:
          prev.activeGroupId === groupId ? (remainingGroups[0]?.id ?? '') : prev.activeGroupId,
      };
    });

    showUndoSnackbar(
      state.lang === 'bm'
        ? `Kumpulan "${groupSnapshot.name}" dipadam`
        : `Group "${groupSnapshot.name}" deleted`,
      async () => {
        setState((prev) => ({
          ...prev,
          groups: [...prev.groups, groupSnapshot],
          groupBills: [...billsSnapshot, ...prev.groupBills],
          settlements: [...settlementsSnapshot, ...prev.settlements],
          activeGroupId: groupSnapshot.id,
        }));
        if (firebaseUid) {
          await fsRestoreGroupData(firebaseUid, {
            group: groupSnapshot,
            bills: billsSnapshot,
            settlements: settlementsSnapshot,
          });
        }
      },
    );
  };

  const handleAddMember = (groupId: string, member: Housemate) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId ? { ...g, members: [...g.members, member] } : g,
      ),
    }));
    if (firebaseUid) {
      void fsAddGroupMember(firebaseUid, groupId, member).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(state.lang === 'en' ? `${member.name} added to group!` : `${member.name} ditambah!`);
  };

  const handleRecordPayment = (settlementId: string) => {
    const target = state.settlements.find((s) => s.id === settlementId);
    const paidVia =
      state.lang === 'en' ? 'Paid via DuitNow · Today' : 'Dibayar melalui DuitNow · Hari ini';
    setState((prev) => ({
      ...prev,
      settlements: prev.settlements.map((s) =>
        s.id === settlementId ? { ...s, status: 'pending_confirmation', paidVia } : s,
      ),
    }));
    if (firebaseUid) {
      void fsUpdateSettlementStatus(firebaseUid, settlementId, {
        status: 'pending_confirmation',
        paidVia,
      }).catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
    if (target) {
      showToast(
        state.lang === 'en'
          ? `Payment of ${formatRM(target.amount)} recorded!`
          : `Bayaran ${formatRM(target.amount)} direkodkan!`,
      );
    }
  };

  const handleConfirmSettlement = (settlementId: string) => {
    const target = state.settlements.find((s) => s.id === settlementId);
    const updatedLabel = state.lang === 'en' ? 'Settled today' : 'Selesai hari ini';
    setState((prev) => ({
      ...prev,
      settlements: prev.settlements.map((s) =>
        s.id === settlementId ? { ...s, status: 'settled', updatedLabel } : s,
      ),
    }));
    if (firebaseUid) {
      void fsUpdateSettlementStatus(firebaseUid, settlementId, {
        status: 'settled',
        updatedLabel,
      }).catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
    if (target) {
      showToast(
        state.lang === 'en'
          ? `${target.fromName} → ${target.toName} marked settled!`
          : `${target.fromName} → ${target.toName} disahkan selesai!`,
      );
    }
  };

  const handleSaveSplitBill = (payload: {
    bill: GroupBill;
    payer: Housemate;
    settlementsToCreate: Array<Omit<GroupSettlement, 'id'>>;
  }) => {
    const baseTs = Date.now();
    const createdSettlements: GroupSettlement[] = payload.settlementsToCreate.map((s, idx) => ({
      ...s,
      id: `set-${baseTs}-${idx}`,
    }));
    setState((prev) => ({
      ...prev,
      groupBills: [payload.bill, ...prev.groupBills],
      settlements: [...createdSettlements, ...prev.settlements],
    }));
    if (firebaseUid) {
      void fsCreateGroupBillAndSettlements(firebaseUid, payload.bill, createdSettlements).catch(
        (err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    setSplitWizardOpen(false);
    setSplitWizardDraft(null);
    showToast(
      state.lang === 'en'
        ? `Split "${payload.bill.title}" (${formatRM(payload.bill.total)}) saved!`
        : `Bil kongsi "${payload.bill.title}" (${formatRM(payload.bill.total)}) disimpan!`,
    );
  };

  const handleRefreshAiTips = async () => {
    const data = await aiPost<{ tips?: typeof state.aiTips }>('insights', {
      lang: state.lang,
      summary: {
        monthlyIncome: metrics.totalIncome,
        commitments: metrics.totalCommitments,
        savingsGoal: state.savingsGoal,
        savedThisMonth: state.savedThisMonth,
        spentThisMonth: metrics.totalSpent,
        dailySafeToSpend: Number(metrics.dailySafeToSpend.toFixed(2)),
        daysLeft: metrics.daysLeft,
        categoryTotals: metrics.categoryTotals,
        recentExpenses: metrics.monthExpenses.slice(0, 6).map((e) => ({
          description: e.description,
          amount: e.amount,
          category: e.category,
        })),
        totalOwed: metrics.totalOwed,
      },
    });
    const nextTips = data.tips;
    if (Array.isArray(nextTips) && nextTips.length > 0) {
      setState((prev) => ({ ...prev, aiTips: nextTips }));
      if (firebaseUid) {
        void fsSaveAiInsights(firebaseUid, nextTips).catch((err) =>
          setFirestoreError(err instanceof Error ? err : new Error(String(err))),
        );
      }
      showToast(state.lang === 'en' ? 'AI insights updated!' : 'Tip AI dikemaskini!');
    }
  };

  // Settings & Budget CRUD
  const handleAddIncome = (source: Omit<IncomeSource, 'id'>) => {
    const newSrc: IncomeSource = { ...source, id: `inc-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      incomeSources: [...prev.incomeSources, newSrc],
    }));
    if (firebaseUid) {
      void fsAddIncomeSource(firebaseUid, newSrc).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(state.lang === 'en' ? 'Income added' : 'Pendapatan ditambah');
  };

  const handleDeleteIncome = (id: string) => {
    setState((prev) => ({
      ...prev,
      incomeSources: prev.incomeSources.filter((s) => s.id !== id),
    }));
    if (firebaseUid) {
      void fsDeleteIncomeSource(firebaseUid, id).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleSaveCategory = (cat: CategoryBudget, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      categories: isNew
        ? [...prev.categories, cat]
        : prev.categories.map((c) => (c.id === cat.id ? cat : c)),
    }));
    if (firebaseUid) {
      void fsSaveCategory(firebaseUid, cat, isNew).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(state.lang === 'bm' ? 'Kategori disimpan' : 'Category saved');
  };

  const handleDeleteCategory = (id: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
    if (firebaseUid) {
      void fsDeleteCategory(firebaseUid, id).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleUpdateCommitments = (next: FixedCommitment[]) => {
    const prevIds = state.commitments.map((c) => c.id);
    setState((prev) => ({ ...prev, commitments: next }));
    if (firebaseUid) {
      void fsReplaceCommitments(firebaseUid, prevIds, next).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(state.lang === 'en' ? 'Commitments updated' : 'Komitmen dikemaskini');
  };

  const handleSaveRecurring = (item: RecurringTransaction, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      recurringItems: isNew
        ? [...prev.recurringItems, item]
        : prev.recurringItems.map((r) => (r.id === item.id ? item : r)),
    }));
    if (firebaseUid) {
      void fsSaveRecurring(firebaseUid, item, isNew).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(state.lang === 'bm' ? 'Jadual berulang disimpan' : 'Recurring schedule saved');
  };

  const handleDeleteRecurring = (id: string) => {
    setState((prev) => ({
      ...prev,
      recurringItems: prev.recurringItems.filter((r) => r.id !== id),
    }));
    if (firebaseUid) {
      void fsDeleteRecurring(firebaseUid, id).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleSaveSavingsGoal = (goal: SavingsGoal, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      savingsGoals: isNew
        ? [...prev.savingsGoals, goal]
        : prev.savingsGoals.map((g) => (g.id === goal.id ? goal : g)),
    }));
    if (firebaseUid) {
      void fsSaveSavingsGoal(firebaseUid, goal, isNew).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(state.lang === 'bm' ? 'Sasaran simpanan disimpan' : 'Savings goal updated');
  };

  const handleDeleteSavingsGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
    }));
    if (firebaseUid) {
      void fsDeleteSavingsGoal(firebaseUid, id).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleUpdateProfile = (patch: {
    name: string;
    firstName: string;
    campus: string;
    paydayDay: number;
    monthlyAllowance: number;
    carryOverEnabled: boolean;
  }) => {
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        name: patch.name,
        firstName: patch.firstName,
        campus: patch.campus,
        paydayDay: patch.paydayDay,
        monthlyAllowance: patch.monthlyAllowance,
        carryOverEnabled: patch.carryOverEnabled,
      },
    }));
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, {
        displayName: patch.name,
        firstName: patch.firstName,
        campus: patch.campus,
        paydayDay: patch.paydayDay,
        monthlyAllowance: patch.monthlyAllowance,
        carryOverEnabled: patch.carryOverEnabled,
      }).catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
    showToast(state.lang === 'en' ? 'Profile updated' : 'Profil dikemaskini');
  };

  const handleToggleCarryOver = (enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, carryOverEnabled: enabled },
    }));
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, { carryOverEnabled: enabled }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleUpdateReminderPrefs = (prefs: ReminderPreferences) => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, reminderPrefs: prefs },
    }));
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, { reminderPrefs: prefs }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleDeleteAccount = async () => {
    if (!firebaseUid || !auth.currentUser) return;
    await fsDeleteAllAccountData(firebaseUid);
    try {
      await deleteUser(auth.currentUser);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      if (code === 'auth/requires-recent-login') {
        await signOut(auth);
        throw new Error(
          state.lang === 'bm'
            ? 'Data telah dipadam. Sila log masuk semula untuk melengkapkan pemadaman akaun.'
            : 'Data erased. Please sign in again to complete Firebase Auth deletion.',
        );
      }
      throw err;
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen ambient-canvas flex items-center justify-center">
        <div className="glass-card rounded-2xl px-6 py-4 flex items-center gap-3 text-sm font-semibold text-primary">
          <span>Loading SiswaBajet...</span>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !state.isAuthenticated) {
    return <AuthView lang={state.lang} onToggleLang={toggleLanguage} />;
  }

  let breadcrumbParent: string | undefined;
  let breadcrumbCurrent = t(state.lang, 'nav_dashboard');
  let onBreadcrumbParentClick: (() => void) | undefined;

  if (activeTab === 'expenses') {
    breadcrumbCurrent = t(state.lang, 'nav_expenses');
  } else if (activeTab === 'groups') {
    breadcrumbParent = t(state.lang, 'nav_groups');
    breadcrumbCurrent = splitWizardOpen
      ? `${activeGroup?.name ?? 'Group'} · ${t(state.lang, 'split_bill_title')}`
      : (activeGroup?.name ?? t(state.lang, 'nav_groups'));
    onBreadcrumbParentClick = () => setSplitWizardOpen(false);
  } else if (activeTab === 'insights') {
    breadcrumbCurrent = t(state.lang, 'nav_insights');
  } else if (activeTab === 'profile') {
    breadcrumbCurrent = t(state.lang, 'income_budget');
  }

  return (
    <>
      <AppShell
        lang={state.lang}
        theme={state.user.theme}
        now={now}
        todayMonthKey={todayParts.monthKey}
        selectedMonthKey={selectedMonthKey}
        onShiftMonth={(delta) => setSelectedMonthKey((prev) => shiftMonthKey(prev, delta))}
        onBackToCurrentMonth={() => setSelectedMonthKey(todayParts.monthKey)}
        activeTab={activeTab}
        breadcrumbCurrent={breadcrumbCurrent}
        breadcrumbParent={breadcrumbParent}
        onBreadcrumbParentClick={onBreadcrumbParentClick}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'groups') {
            setSplitWizardOpen(false);
          }
        }}
        onToggleLang={toggleLanguage}
        onToggleTheme={toggleTheme}
        onOpenQuickAdd={() => {
          setEditingExpense(null);
          setQuickAddOpen(true);
        }}
        user={state.user}
        activeGroup={activeGroup}
        remainingBalance={metrics.remaining}
        daysLeft={metrics.daysLeft}
        alerts={alerts}
      >
        <Suspense
          fallback={
            <div
              className="flex items-center justify-center py-24"
              role="status"
              aria-live="polite"
            >
              <span
                className="material-symbols-outlined animate-spin text-primary"
                aria-hidden="true"
              >
                progress_activity
              </span>
              <span className="sr-only">{state.lang === 'bm' ? 'Memuatkan…' : 'Loading…'}</span>
            </div>
          }
        >
          {activeTab === 'dashboard' && (
            <DashboardView
              lang={state.lang}
              firstName={state.user.firstName}
              campus={state.user.campus}
              now={now}
              selectedMonthKey={selectedMonthKey}
              onboardingCompleted={state.user.onboardingCompleted}
              dailySafeToSpend={metrics.dailySafeToSpend}
              leftToday={metrics.leftToday}
              daysLeft={metrics.daysLeft}
              monthProgressPct={metrics.monthProgressPct}
              totalIncome={metrics.totalIncome}
              totalCommitments={metrics.totalCommitments}
              totalSpent={metrics.totalSpent}
              remaining={metrics.remaining}
              carryOverAmount={metrics.carryOverAmount}
              totalOwed={metrics.totalOwed}
              activeGroupCount={state.groups.length}
              categories={state.categories}
              categoryTotals={metrics.categoryTotals}
              savingsGoals={state.savingsGoals}
              recentExpenses={metrics.monthExpenses}
              alerts={alerts}
              onNavigate={(tab) => setActiveTab(tab)}
              onOpenQuickAdd={() => {
                setEditingExpense(null);
                setQuickAddOpen(true);
              }}
              onOpenOnboarding={() => setOnboardingDismissed(false)}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesView
              lang={state.lang}
              expenses={state.expenses}
              categories={state.categories}
              selectedMonthKey={selectedMonthKey}
              onEditExpense={(exp) => {
                setEditingExpense(exp);
                setQuickAddOpen(true);
              }}
              onDeleteExpense={handleDeleteExpenseWithUndo}
              onOpenQuickAdd={() => {
                setEditingExpense(null);
                setQuickAddOpen(true);
              }}
            />
          )}

          {activeTab === 'groups' && (
            <GroupsView
              lang={state.lang}
              selectedMonthKey={selectedMonthKey}
              groups={state.groups}
              activeGroupId={state.activeGroupId}
              groupBills={state.groupBills}
              settlements={state.settlements}
              wizardOpen={splitWizardOpen}
              wizardDraft={splitWizardDraft}
              onSelectGroup={(groupId) => setState((prev) => ({ ...prev, activeGroupId: groupId }))}
              onCreateGroup={handleCreateGroup}
              onDeleteGroup={handleDeleteGroup}
              onAddMember={handleAddMember}
              onOpenWizard={() => {
                setSplitWizardDraft(null);
                setSplitWizardOpen(true);
              }}
              onCloseWizard={() => {
                setSplitWizardOpen(false);
                setSplitWizardDraft(null);
              }}
              onRecordPayment={handleRecordPayment}
              onConfirmSettlement={handleConfirmSettlement}
              onSaveSplitBill={handleSaveSplitBill}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'insights' && (
            <InsightsView
              lang={state.lang}
              selectedMonthKey={selectedMonthKey}
              totalIncome={metrics.totalIncome}
              totalSpent={metrics.totalSpent}
              dailySafeToSpend={metrics.dailySafeToSpend}
              categories={state.categories}
              categoryTotals={metrics.categoryTotals}
              expenses={state.expenses}
              aiTips={state.aiTips}
              onRefreshAiTips={handleRefreshAiTips}
              onOpenAiChat={() => setAiChatOpen(true)}
              onOpenReceiptScanner={() => setScannerOpen(true)}
            />
          )}

          {activeTab === 'profile' && (
            <BudgetPlanView
              lang={state.lang}
              theme={state.user.theme}
              user={state.user}
              categories={state.categories}
              expenses={state.expenses}
              incomeSources={state.incomeSources}
              commitments={state.commitments}
              recurringItems={state.recurringItems}
              savingsGoals={state.savingsGoals}
              totalIncome={metrics.totalIncome}
              totalCommitments={metrics.totalCommitments}
              netFreeToSpend={metrics.netFreeToSpend}
              onToggleLang={toggleLanguage}
              onToggleTheme={toggleTheme}
              onToggleCarryOver={handleToggleCarryOver}
              onUpdateReminderPrefs={handleUpdateReminderPrefs}
              onAddIncome={handleAddIncome}
              onDeleteIncome={handleDeleteIncome}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              onUpdateCommitments={handleUpdateCommitments}
              onSaveRecurring={handleSaveRecurring}
              onDeleteRecurring={handleDeleteRecurring}
              onSaveSavingsGoal={handleSaveSavingsGoal}
              onDeleteSavingsGoal={handleDeleteSavingsGoal}
              onUpdateProfile={handleUpdateProfile}
              onDeleteAccount={handleDeleteAccount}
              onSignOut={handleSignOut}
            />
          )}
        </Suspense>
      </AppShell>

      {/* Modals */}
      <OnboardingModal
        lang={state.lang}
        isOpen={showOnboarding}
        initialName={state.user.name}
        onSkip={handleSkipOnboarding}
        onComplete={handleCompleteOnboarding}
      />

      <QuickAddModal
        lang={state.lang}
        isOpen={quickAddOpen}
        categories={state.categories}
        editingExpense={editingExpense}
        defaultDateKey={
          selectedMonthKey === todayParts.monthKey ? todayParts.dateKey : `${selectedMonthKey}-01`
        }
        onClose={() => {
          setQuickAddOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      <AiAssistantModal
        lang={state.lang}
        isOpen={aiChatOpen}
        onClose={() => setAiChatOpen(false)}
        financialContext={{
          selectedMonthKey,
          monthlyIncome: metrics.totalIncome,
          commitments: metrics.totalCommitments,
          savingsGoal: state.savingsGoal,
          spentThisMonth: metrics.totalSpent,
          remainingThisMonth: metrics.remaining,
          dailySafeToSpend: Number(metrics.dailySafeToSpend.toFixed(2)),
          leftToday: Number(metrics.leftToday.toFixed(2)),
          daysLeft: metrics.daysLeft,
          categoryTotals: metrics.categoryTotals,
          totalOwedInGroups: metrics.totalOwed,
        }}
      />

      <ReceiptScannerModal
        lang={state.lang}
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onSavePersonalExpense={(payload) => handleSaveExpense(payload)}
        onSendToSplitWizard={(draft) => {
          setSplitWizardDraft(draft);
          setActiveTab('groups');
          setSplitWizardOpen(true);
        }}
      />

      {/* 5-second Undo Snackbar */}
      {undoSnackbar && (
        <div
          role="status"
          className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-inverse-surface text-inverse-on-surface shadow-xl text-xs font-semibold"
        >
          <span>{undoSnackbar.message}</span>
          <button
            type="button"
            onClick={() => {
              const fn = undoSnackbar.undo;
              setUndoSnackbar(null);
              void fn();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary text-on-primary font-bold hover:opacity-90"
          >
            <RotateCcw size={13} />
            <span>{t(state.lang, 'undo')}</span>
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && !undoSnackbar && (
        <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-inverse-surface text-inverse-on-surface shadow-lg text-xs font-semibold">
          <CheckCircle2 size={16} className="text-primary-fixed-dim" />
          <span>{toastMsg}</span>
        </div>
      )}
    </>
  );
}
````

### FILE: src/aiClient.ts

````ts
import { auth } from './firebase';

export type AiAction = 'chat' | 'insights' | 'scan-receipt';

/**
 * Calls the secured AI endpoints with the signed-in user's Firebase ID token.
 * Throws an Error with a user-friendly message on any failure.
 */
export async function aiPost<T>(action: AiAction, body: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to use AI features.');
  }
  const token = await user.getIdToken();

  let res: Response;
  try {
    res = await fetch(`/api/ai/${action}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      typeof navigator !== 'undefined' && navigator.onLine === false
        ? 'You are offline. AI features need an internet connection.'
        : 'Could not reach the AI service. Please try again.',
    );
  }

  const raw = await res.text();
  let data: unknown = {};
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error(
        res.ok
          ? 'Received an invalid response from the AI service.'
          : `AI service error (${res.status}). Check that GEMINI_API_KEY is configured.`,
      );
    }
  }
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `AI service error (${res.status}).`);
  }
  return data as T;
}
````

### FILE: src/firebase.ts

````ts
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const resolvedConfig = {
  ...firebaseConfig,
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfig.appId,
  firestoreDatabaseId:
    import.meta.env.VITE_FIREBASE_DATABASE_ID || firebaseConfig.firestoreDatabaseId,
};

const app = initializeApp(resolvedConfig);

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      resolvedConfig.firestoreDatabaseId,
    );
  } catch {
    return getFirestore(app, resolvedConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const firebaseProjectInfo = {
  projectId: resolvedConfig.projectId,
  firestoreDatabaseId: resolvedConfig.firestoreDatabaseId,
};

let pendingSignupName: string | null = null;

export function setPendingSignupName(name: string | null): void {
  pendingSignupName = name ? name.trim() : null;
}

export function consumePendingSignupName(): string | null {
  const val = pendingSignupName;
  pendingSignupName = null;
  return val;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
````

### FILE: src/firebaseSync.ts

````ts
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentReference,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  addDaysToDateKey,
  computeNextMonthlyDateKey,
  dateKeyToMs,
  DEFAULT_CATEGORIES,
  DEFAULT_REMINDER_PREFS,
  formatShortDate,
  getMalaysiaDateParts,
  normalizeCategoryName,
  normalizePaymentMethod,
} from './store';
import type {
  AiInsightTip,
  CategoryBudget,
  Expense,
  FixedCommitment,
  GroupBill,
  GroupSettlement,
  Housemate,
  IncomeSource,
  IncomeSourceType,
  Language,
  PaymentMethod,
  RecurringTransaction,
  ReminderPreferences,
  SavingsGoal,
  SplitGroup,
  ThemeMode,
  UserProfile,
} from './types';

function clampStr(val: string, maxLen: number, fallback = ''): string {
  const clean = (val || fallback).trim();
  if (!clean) return fallback.slice(0, maxLen);
  return clean.slice(0, maxLen);
}

function clampStrAllowEmpty(val: string, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

async function deleteRefsInBatches(refs: DocumentReference[]): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const chunk = refs.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((r) => batch.delete(r));
    await batch.commit();
  }
}

/**
 * Hard safety caps for live listeners. They are intentionally far above normal personal use
 * (a student logging ~10 items/day stays under 4k expenses a year) so data never silently
 * disappears; when a cap is hit the app is told via onLimitReached.
 */
export const QUERY_LIMITS = {
  expenses: 10000,
  incomeSources: 1000,
  settlements: 5000,
  billsPerGroup: 2000,
} as const;

/**
 * Collect EVERY document in a collection that belongs to uid, page by page
 * (document-ID order, so no composite index is required).
 */
async function collectAllOwnedDocs(
  collectionPath: string,
  uid: string,
): Promise<QueryDocumentSnapshot[]> {
  const PAGE = 400;
  const all: QueryDocumentSnapshot[] = [];
  let last: QueryDocumentSnapshot | undefined;
  for (;;) {
    const q = last
      ? query(
          collection(db, collectionPath),
          where('ownerId', '==', uid),
          startAfter(last),
          limit(PAGE),
        )
      : query(collection(db, collectionPath), where('ownerId', '==', uid), limit(PAGE));
    const snap = await getDocs(q);
    all.push(...snap.docs);
    if (snap.docs.length < PAGE) break;
    last = snap.docs[snap.docs.length - 1];
  }
  return all;
}

export async function bootstrapUserFirestore(
  uid: string,
  authUser: { displayName: string | null; email: string | null },
  preferredLang: Language,
  preferredTheme: ThemeMode = 'light',
): Promise<void> {
  const userDocRef = doc(db, 'users', uid);
  const userPath = `users/${uid}`;
  try {
    const existingSnap = await getDoc(userDocRef);
    if (existingSnap.exists()) {
      // Ensure default categories exist for older accounts
      const catSnap = await getDocs(
        query(collection(db, `${userPath}/categories`), where('ownerId', '==', uid), limit(1)),
      );
      if (catSnap.empty) {
        const catBatch = writeBatch(db);
        DEFAULT_CATEGORIES.forEach((cat) => {
          catBatch.set(doc(db, `${userPath}/categories`, cat.id), {
            ownerId: uid,
            name: cat.name,
            nameBm: cat.nameBm || cat.name,
            icon: cat.icon,
            color: cat.color,
            monthlyBudget: cat.monthlyBudget,
            isDefault: true,
            order: cat.order,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await catBatch.commit();
      }
      return;
    }

    const displayName = clampStr(authUser.displayName || 'Siswa User', 80, 'Siswa User');
    const firstName = clampStr(displayName.split(' ')[0] || 'Siswa', 40, 'Siswa');
    const email = clampStr(authUser.email || 'student@siswabajet.my', 160, 'student@siswabajet.my');

    const batch = writeBatch(db);

    batch.set(userDocRef, {
      ownerId: uid,
      displayName,
      firstName,
      campus: 'UiTM Shah Alam',
      lang: preferredLang,
      theme: preferredTheme,
      paydayDay: 1,
      monthlyAllowance: 0,
      carryOverEnabled: true,
      onboardingCompleted: false,
      reminderPrefs: DEFAULT_REMINDER_PREFS,
      savingsGoal: 0,
      savedThisMonth: 0,
      seeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'private', 'info'), {
      ownerId: uid,
      email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    DEFAULT_CATEGORIES.forEach((cat) => {
      batch.set(doc(db, 'users', uid, 'categories', cat.id), {
        ownerId: uid,
        name: cat.name,
        nameBm: cat.nameBm || cat.name,
        icon: cat.icon,
        color: cat.color,
        monthlyBudget: cat.monthlyBudget,
        isDefault: true,
        order: cat.order,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export interface FirestoreSyncCallbacks {
  onProfile: (
    profile: Partial<UserProfile> & {
      lang: Language;
      savingsGoal: number;
      savedThisMonth: number;
    },
  ) => void;
  onPrivateInfo: (email: string) => void;
  onCategories: (categories: CategoryBudget[]) => void;
  onExpenses: (expenses: Expense[]) => void;
  onIncomeSources: (sources: IncomeSource[]) => void;
  onCommitments: (commitments: FixedCommitment[]) => void;
  onRecurring: (items: RecurringTransaction[]) => void;
  onSavingsGoals: (goals: SavingsGoal[]) => void;
  onGroupsAndBills: (groups: SplitGroup[], bills: GroupBill[]) => void;
  onSettlements: (settlements: GroupSettlement[]) => void;
  onAiInsights: (tips: AiInsightTip[]) => void;
  onFatalError: (err: Error) => void;
  onLimitReached?: (collectionName: string) => void;
}

export function subscribeUserBudgetData(
  uid: string,
  callbacks: FirestoreSyncCallbacks,
): () => void {
  const unsubs: Array<() => void> = [];

  const safeError = (err: unknown, op: OperationType, path: string) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      callbacks.onFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  // 1. User profile doc
  const userPath = `users/${uid}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        const rp = (d.reminderPrefs ?? {}) as Partial<ReminderPreferences>;
        callbacks.onProfile({
          name: String(d.displayName ?? 'Siswa User'),
          firstName: String(d.firstName ?? 'Siswa'),
          campus: String(d.campus ?? 'UiTM Shah Alam'),
          paydayDay: Number(d.paydayDay ?? 1),
          monthlyAllowance: Number(d.monthlyAllowance ?? 0),
          carryOverEnabled: d.carryOverEnabled !== false,
          onboardingCompleted: d.onboardingCompleted === true,
          theme: (d.theme === 'dark' ? 'dark' : 'light') as ThemeMode,
          reminderPrefs: {
            budget80: rp.budget80 !== false,
            overDailyLimit: rp.overDailyLimit !== false,
            monthEnd3Days: rp.monthEnd3Days !== false,
            unpaidSplitBill: rp.unpaidSplitBill !== false,
            recurringTomorrow: rp.recurringTomorrow !== false,
          },
          lang: (d.lang === 'bm' ? 'bm' : 'en') as Language,
          savingsGoal: Number(d.savingsGoal ?? 0),
          savedThisMonth: Number(d.savedThisMonth ?? 0),
        });
      },
      (err) => safeError(err, OperationType.GET, userPath),
    ),
  );

  // 2. Private info doc
  void getDoc(doc(db, 'users', uid, 'private', 'info'))
    .then((snap) => {
      if (snap.exists()) {
        callbacks.onPrivateInfo(String(snap.data().email ?? ''));
      }
    })
    .catch((err) => safeError(err, OperationType.GET, `users/${uid}/private/info`));

  // 3. Categories
  const categoriesPath = `users/${uid}/categories`;
  unsubs.push(
    onSnapshot(
      query(collection(db, categoriesPath), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const list: CategoryBudget[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              name: String(d.name ?? 'Lain-lain'),
              nameBm: d.nameBm ? String(d.nameBm) : undefined,
              icon: String(d.icon ?? 'tag'),
              color: String(d.color ?? '#00685f'),
              monthlyBudget: Number(d.monthlyBudget ?? 0),
              isDefault: Boolean(d.isDefault),
              order: Number(d.order ?? 0),
            };
          })
          .sort((a, b) => a.order - b.order);
        callbacks.onCategories(list.length > 0 ? list : DEFAULT_CATEGORIES);
      },
      (err) => safeError(err, OperationType.LIST, categoriesPath),
    ),
  );

  // 4. Expenses
  const expensesPath = `users/${uid}/expenses`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, expensesPath),
        where('ownerId', '==', uid),
        limit(QUERY_LIMITS.expenses),
      ),
      (snap) => {
        if (snap.size >= QUERY_LIMITS.expenses) callbacks.onLimitReached?.('expenses');
        const todayKey = getMalaysiaDateParts().dateKey;
        const list: Expense[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            const createdAtMs = Number(d.createdAtMs ?? Date.now());
            const dateMs = Number(d.dateMs ?? createdAtMs);
            const derivedParts = getMalaysiaDateParts(new Date(dateMs));
            const dateKey = String(d.dateKey || derivedParts.dateKey);
            const monthKey = String(d.monthKey || dateKey.slice(0, 7));
            return {
              id: docSnap.id,
              description: String(d.description ?? ''),
              amount: Number(d.amount ?? 0),
              category: normalizeCategoryName(String(d.category ?? 'Lain-lain')),
              paymentMethod: normalizePaymentMethod(String(d.paymentMethod ?? 'DuitNow')),
              dateLabel: String(d.dateLabel ?? ''),
              dateMs,
              dateKey,
              monthKey,
              isToday: dateKey === todayKey,
              isOneOff: Boolean(d.isOneOff),
              groupTag: d.groupTag ? String(d.groupTag) : undefined,
              recurringId: d.recurringId ? String(d.recurringId) : undefined,
              createdAt: createdAtMs,
            };
          })
          .sort((a, b) => b.dateMs - a.dateMs || b.createdAt - a.createdAt);
        callbacks.onExpenses(list);
      },
      (err) => safeError(err, OperationType.LIST, expensesPath),
    ),
  );

  // 5. Income Sources
  const incomePath = `users/${uid}/incomeSources`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, incomePath),
        where('ownerId', '==', uid),
        limit(QUERY_LIMITS.incomeSources),
      ),
      (snap) => {
        const today = getMalaysiaDateParts();
        const list: IncomeSource[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const dateMs = Number(d.dateMs ?? Date.now());
          const dateKey = String(d.dateKey || getMalaysiaDateParts(new Date(dateMs)).dateKey);
          const isRecurring = d.isRecurring !== undefined ? Boolean(d.isRecurring) : true;
          return {
            id: docSnap.id,
            name: String(d.name ?? ''),
            monthlyAmount: Number(d.monthlyAmount ?? 0),
            sourceType: (d.sourceType || 'allowance') as IncomeSourceType,
            icon: String(d.icon ?? 'payments'),
            isRecurring,
            isSemesterSmoothed: Boolean(d.isSemesterSmoothed),
            semesterTotal: Number(d.semesterTotal ?? 0),
            semesterMonths: Number(d.semesterMonths ?? 1),
            dateMs,
            dateKey,
            monthKey: String(d.monthKey || (isRecurring ? 'recurring' : today.monthKey)),
          };
        });
        callbacks.onIncomeSources(list);
      },
      (err) => safeError(err, OperationType.LIST, incomePath),
    ),
  );

  // 6. Commitments
  const commitmentsPath = `users/${uid}/commitments`;
  unsubs.push(
    onSnapshot(
      query(collection(db, commitmentsPath), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        const list: FixedCommitment[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name ?? ''),
            amount: Number(d.amount ?? 0),
            icon: String(d.icon ?? 'event_repeat'),
            iconColorClass: String(d.iconColorClass ?? 'text-primary'),
          };
        });
        callbacks.onCommitments(list);
      },
      (err) => safeError(err, OperationType.LIST, commitmentsPath),
    ),
  );

  // 7. Recurring Transactions
  const recurringPath = `users/${uid}/recurring`;
  unsubs.push(
    onSnapshot(
      query(collection(db, recurringPath), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const list: RecurringTransaction[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            kind: d.kind === 'income' ? 'income' : 'expense',
            title: String(d.title ?? ''),
            amount: Number(d.amount ?? 0),
            category: String(d.category ?? 'Lain-lain'),
            paymentMethod: normalizePaymentMethod(String(d.paymentMethod ?? 'Bank')),
            frequency: d.frequency === 'weekly' ? 'weekly' : 'monthly',
            dayOfMonth: Number(d.dayOfMonth ?? 1),
            dayOfWeek: Number(d.dayOfWeek ?? 1),
            nextDueDateKey: String(d.nextDueDateKey ?? getMalaysiaDateParts().dateKey),
            lastGeneratedDateKey: String(d.lastGeneratedDateKey ?? ''),
            active: d.active !== false,
          };
        });
        callbacks.onRecurring(list);
      },
      (err) => safeError(err, OperationType.LIST, recurringPath),
    ),
  );

  // 8. Savings Goals
  const goalsPath = `users/${uid}/savingsGoals`;
  unsubs.push(
    onSnapshot(
      query(collection(db, goalsPath), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        const list: SavingsGoal[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title ?? ''),
            targetAmount: Number(d.targetAmount ?? 0),
            currentAmount: Number(d.currentAmount ?? 0),
            targetDateKey: String(d.targetDateKey ?? ''),
            icon: String(d.icon ?? 'target'),
          };
        });
        callbacks.onSavingsGoals(list);
      },
      (err) => safeError(err, OperationType.LIST, goalsPath),
    ),
  );

  // 9. Groups + Members + Bills
  const groupsPath = `users/${uid}/groups`;
  unsubs.push(
    onSnapshot(
      query(collection(db, groupsPath), where('ownerId', '==', uid), limit(25)),
      (snap) => {
        void Promise.all(
          snap.docs.map(async (groupSnap) => {
            const d = groupSnap.data();
            const membersPath = `${groupsPath}/${groupSnap.id}/members`;
            const billsPath = `${groupsPath}/${groupSnap.id}/bills`;
            const [membersSnap, billsSnap] = await Promise.all([
              getDocs(query(collection(db, membersPath), where('ownerId', '==', uid), limit(30))),
              getDocs(
                query(
                  collection(db, billsPath),
                  where('ownerId', '==', uid),
                  limit(QUERY_LIMITS.billsPerGroup),
                ),
              ),
            ]);

            const group: SplitGroup = {
              id: groupSnap.id,
              name: String(d.name ?? ''),
              location: String(d.location ?? ''),
              monthlyPool: Number(d.monthlyPool ?? 0),
              members: membersSnap.docs.map((mSnap) => {
                const md = mSnap.data();
                return {
                  id: mSnap.id,
                  name: String(md.name ?? ''),
                  initials: String(md.initials ?? ''),
                  phone: String(md.phone ?? ''),
                  avatarClass: String(md.avatarClass ?? 'bg-primary text-on-primary'),
                };
              }),
            };

            const bills: GroupBill[] = billsSnap.docs.map((bSnap) => {
              const bd = bSnap.data();
              return {
                id: bSnap.id,
                groupId: groupSnap.id,
                title: String(bd.title ?? ''),
                subtotal: Number(bd.subtotal ?? 0),
                serviceCharge: Number(bd.serviceCharge ?? 0),
                sst: Number(bd.sst ?? 0),
                total: Number(bd.total ?? 0),
                payerMemberId: String(bd.payerMemberId ?? ''),
                payerName: String(bd.payerName ?? ''),
                splitMethod: String(bd.splitMethod ?? 'Equal'),
                dateMs: Number(bd.dateMs ?? Date.now()),
                dateKey: String(bd.dateKey ?? getMalaysiaDateParts().dateKey),
                monthKey: String(bd.monthKey ?? getMalaysiaDateParts().monthKey),
              };
            });

            return { group, bills };
          }),
        )
          .then((results) => {
            const groups = results.map((r) => r.group);
            const bills = results.flatMap((r) => r.bills).sort((a, b) => b.dateMs - a.dateMs);
            callbacks.onGroupsAndBills(groups, bills);
          })
          .catch((err) => safeError(err, OperationType.LIST, groupsPath));
      },
      (err) => safeError(err, OperationType.LIST, groupsPath),
    ),
  );

  // 10. Settlements
  const settlementsPath = `users/${uid}/settlements`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, settlementsPath),
        where('ownerId', '==', uid),
        limit(QUERY_LIMITS.settlements),
      ),
      (snap) => {
        const list: GroupSettlement[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const dateMs = Number(d.dateMs ?? Date.now());
          const parts = getMalaysiaDateParts(new Date(dateMs));
          return {
            id: docSnap.id,
            groupId: String(d.groupId ?? ''),
            billId: d.billId ? String(d.billId) : undefined,
            fromMemberId: String(d.fromMemberId ?? ''),
            fromName: String(d.fromName ?? ''),
            fromInitials: String(d.fromInitials ?? ''),
            toMemberId: String(d.toMemberId ?? ''),
            toName: String(d.toName ?? ''),
            toInitials: String(d.toInitials ?? ''),
            description: String(d.description ?? ''),
            amount: Number(d.amount ?? 0),
            duitNowPhone: String(d.duitNowPhone ?? ''),
            status: d.status as GroupSettlement['status'],
            paidVia: d.paidVia ? String(d.paidVia) : undefined,
            updatedLabel: d.updatedLabel ? String(d.updatedLabel) : undefined,
            dateMs,
            dateKey: String(d.dateKey || parts.dateKey),
            monthKey: String(d.monthKey || parts.monthKey),
          };
        });
        callbacks.onSettlements(list);
      },
      (err) => safeError(err, OperationType.LIST, settlementsPath),
    ),
  );

  // 11. AI Insights
  const aiPath = `users/${uid}/aiInsights`;
  unsubs.push(
    onSnapshot(
      query(collection(db, aiPath), where('ownerId', '==', uid), limit(10)),
      (snap) => {
        const list: AiInsightTip[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              order: Number(d.order ?? 0),
              tip: {
                icon: String(d.icon ?? 'auto_awesome'),
                badge: String(d.badge ?? ''),
                badgeTone: (d.badgeTone === 'warning' || d.badgeTone === 'primary'
                  ? d.badgeTone
                  : 'success') as AiInsightTip['badgeTone'],
                title: String(d.title ?? ''),
                description: String(d.description ?? ''),
              } satisfies AiInsightTip,
            };
          })
          .sort((a, b) => a.order - b.order)
          .map((item) => item.tip);
        callbacks.onAiInsights(list);
      },
      (err) => safeError(err, OperationType.LIST, aiPath),
    ),
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

// ---------------- User Profile & Settings ----------------

export async function fsUpdateUserFields(
  uid: string,
  fields: Record<string, unknown>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------- Categories ----------------

export async function fsSaveCategory(
  uid: string,
  cat: CategoryBudget,
  isNew: boolean,
): Promise<void> {
  const path = `users/${uid}/categories/${cat.id}`;
  try {
    const ref = doc(db, 'users', uid, 'categories', cat.id);
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        name: clampStr(cat.name, 50, 'Category'),
        nameBm: clampStrAllowEmpty(cat.nameBm || cat.name, 50),
        icon: clampStr(cat.icon, 40, 'tag'),
        color: clampStr(cat.color, 30, '#00685f'),
        monthlyBudget: clampNum(cat.monthlyBudget, 0, 100000),
        isDefault: Boolean(cat.isDefault),
        order: Math.max(0, Math.min(200, Math.round(cat.order))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: clampStr(cat.name, 50, 'Category'),
        nameBm: clampStrAllowEmpty(cat.nameBm || cat.name, 50),
        icon: clampStr(cat.icon, 40, 'tag'),
        color: clampStr(cat.color, 30, '#00685f'),
        monthlyBudget: clampNum(cat.monthlyBudget, 0, 100000),
        order: Math.max(0, Math.min(200, Math.round(cat.order))),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fsDeleteCategory(uid: string, categoryId: string): Promise<void> {
  const path = `users/${uid}/categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Expenses ----------------

export async function fsAddExpense(uid: string, expense: Expense): Promise<void> {
  const path = `users/${uid}/expenses/${expense.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'expenses', expense.id), {
      ownerId: uid,
      description: clampStrAllowEmpty(expense.description, 120),
      amount: clampNum(expense.amount, 0.01, 100000),
      category: clampStr(expense.category, 50, 'Lain-lain'),
      paymentMethod: expense.paymentMethod,
      dateLabel: clampStr(expense.dateLabel || expense.dateKey, 60, expense.dateKey),
      dateMs: expense.dateMs,
      dateKey: expense.dateKey,
      monthKey: expense.monthKey,
      isToday: Boolean(expense.isToday),
      isOneOff: Boolean(expense.isOneOff),
      groupTag: clampStrAllowEmpty(expense.groupTag ?? '', 60),
      recurringId: clampStrAllowEmpty(expense.recurringId ?? '', 128),
      createdAtMs: expense.createdAt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateExpense(uid: string, expense: Expense): Promise<void> {
  const path = `users/${uid}/expenses/${expense.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'expenses', expense.id), {
      description: clampStrAllowEmpty(expense.description, 120),
      amount: clampNum(expense.amount, 0.01, 100000),
      category: clampStr(expense.category, 50, 'Lain-lain'),
      paymentMethod: expense.paymentMethod,
      dateLabel: clampStr(expense.dateLabel || expense.dateKey, 60, expense.dateKey),
      dateMs: expense.dateMs,
      dateKey: expense.dateKey,
      monthKey: expense.monthKey,
      isToday: Boolean(expense.isToday),
      isOneOff: Boolean(expense.isOneOff),
      groupTag: clampStrAllowEmpty(expense.groupTag ?? '', 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsDeleteExpense(uid: string, expenseId: string): Promise<void> {
  const path = `users/${uid}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Income Sources ----------------

export async function fsAddIncomeSource(uid: string, src: IncomeSource): Promise<void> {
  const path = `users/${uid}/incomeSources/${src.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'incomeSources', src.id), {
      ownerId: uid,
      name: clampStr(src.name, 80, 'Income'),
      monthlyAmount: clampNum(src.monthlyAmount, 0, 100000),
      sourceType: src.sourceType || 'allowance',
      icon: clampStr(src.icon, 40, 'payments'),
      isRecurring: Boolean(src.isRecurring),
      isSemesterSmoothed: Boolean(src.isSemesterSmoothed),
      semesterTotal: clampNum(src.semesterTotal ?? 0, 0, 500000),
      semesterMonths: Math.round(clampNum(src.semesterMonths ?? 1, 1, 12)),
      dateMs: src.dateMs,
      dateKey: src.dateKey,
      monthKey: src.monthKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateIncomeSource(uid: string, src: IncomeSource): Promise<void> {
  const path = `users/${uid}/incomeSources/${src.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'incomeSources', src.id), {
      name: clampStr(src.name, 80, 'Income'),
      monthlyAmount: clampNum(src.monthlyAmount, 0, 100000),
      sourceType: src.sourceType || 'allowance',
      icon: clampStr(src.icon, 40, 'payments'),
      isRecurring: Boolean(src.isRecurring),
      isSemesterSmoothed: Boolean(src.isSemesterSmoothed),
      semesterTotal: clampNum(src.semesterTotal ?? 0, 0, 500000),
      semesterMonths: Math.round(clampNum(src.semesterMonths ?? 1, 1, 12)),
      dateMs: src.dateMs,
      dateKey: src.dateKey,
      monthKey: src.monthKey,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsDeleteIncomeSource(uid: string, incomeId: string): Promise<void> {
  const path = `users/${uid}/incomeSources/${incomeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'incomeSources', incomeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Fixed Commitments ----------------

export async function fsReplaceCommitments(
  uid: string,
  previousIds: string[],
  next: FixedCommitment[],
): Promise<void> {
  const path = `users/${uid}/commitments`;
  try {
    const batch = writeBatch(db);
    const nextIds = new Set(next.map((c) => c.id));
    for (const prevId of previousIds) {
      if (!nextIds.has(prevId)) {
        batch.delete(doc(db, path, prevId));
      }
    }
    const prevSet = new Set(previousIds);
    for (const c of next) {
      const ref = doc(db, path, c.id);
      if (prevSet.has(c.id)) {
        batch.update(ref, {
          name: clampStr(c.name, 80, 'Commitment'),
          amount: clampNum(c.amount, 0, 100000),
          icon: clampStr(c.icon, 40, 'event_repeat'),
          iconColorClass: clampStr(c.iconColorClass, 40, 'text-primary'),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ownerId: uid,
          name: clampStr(c.name, 80, 'Commitment'),
          amount: clampNum(c.amount, 0, 100000),
          icon: clampStr(c.icon, 40, 'event_repeat'),
          iconColorClass: clampStr(c.iconColorClass, 40, 'text-primary'),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------- Recurring Transactions ----------------

export async function fsSaveRecurring(
  uid: string,
  item: RecurringTransaction,
  isNew: boolean,
): Promise<void> {
  const path = `users/${uid}/recurring/${item.id}`;
  try {
    const ref = doc(db, 'users', uid, 'recurring', item.id);
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        kind: item.kind,
        title: clampStr(item.title, 80, 'Recurring'),
        amount: clampNum(item.amount, 0.01, 100000),
        category: clampStr(item.category, 50, 'Lain-lain'),
        paymentMethod: item.paymentMethod,
        frequency: item.frequency,
        dayOfMonth: Math.max(1, Math.min(31, Math.round(item.dayOfMonth))),
        dayOfWeek: Math.max(0, Math.min(6, Math.round(item.dayOfWeek))),
        nextDueDateKey: item.nextDueDateKey,
        lastGeneratedDateKey: item.lastGeneratedDateKey || '',
        active: Boolean(item.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        kind: item.kind,
        title: clampStr(item.title, 80, 'Recurring'),
        amount: clampNum(item.amount, 0.01, 100000),
        category: clampStr(item.category, 50, 'Lain-lain'),
        paymentMethod: item.paymentMethod,
        frequency: item.frequency,
        dayOfMonth: Math.max(1, Math.min(31, Math.round(item.dayOfMonth))),
        dayOfWeek: Math.max(0, Math.min(6, Math.round(item.dayOfWeek))),
        nextDueDateKey: item.nextDueDateKey,
        lastGeneratedDateKey: item.lastGeneratedDateKey || '',
        active: Boolean(item.active),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fsDeleteRecurring(uid: string, recurringId: string): Promise<void> {
  const path = `users/${uid}/recurring/${recurringId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'recurring', recurringId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const recurringRunLock = new Set<string>();

export async function fsProcessDueRecurringTransactions(
  uid: string,
  items: RecurringTransaction[],
  lang: Language,
  todayKey: string,
): Promise<number> {
  const lockKey = `${uid}:${todayKey}`;
  if (recurringRunLock.has(lockKey)) return 0;
  const dueItems = items.filter(
    (item) => item.active && item.nextDueDateKey && item.nextDueDateKey <= todayKey,
  );
  if (dueItems.length === 0) return 0;

  recurringRunLock.add(lockKey);
  try {
    const batch = writeBatch(db);
    let createdCount = 0;

    for (const item of dueItems) {
      let cursor = item.nextDueDateKey;
      let lastGen = item.lastGeneratedDateKey;
      let safety = 0;

      while (cursor <= todayKey && safety < 12) {
        safety += 1;
        if (cursor !== lastGen) {
          const dateMs = dateKeyToMs(cursor);
          const monthKey = cursor.slice(0, 7);
          const label = formatShortDate(cursor, lang);

          if (item.kind === 'expense') {
            const expId = `rec-exp-${item.id}-${cursor}`;
            batch.set(doc(db, 'users', uid, 'expenses', expId), {
              ownerId: uid,
              description: clampStr(item.title, 120, 'Recurring Expense'),
              amount: clampNum(item.amount, 0.01, 100000),
              category: clampStr(item.category, 50, 'Lain-lain'),
              paymentMethod: item.paymentMethod,
              dateLabel: label,
              dateMs,
              dateKey: cursor,
              monthKey,
              isToday: cursor === todayKey,
              isOneOff: false,
              groupTag: '',
              recurringId: item.id,
              createdAtMs: dateMs,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            const incId = `rec-inc-${item.id}-${cursor}`;
            batch.set(doc(db, 'users', uid, 'incomeSources', incId), {
              ownerId: uid,
              name: clampStr(item.title, 80, 'Recurring Allowance'),
              monthlyAmount: clampNum(item.amount, 0.01, 100000),
              sourceType: 'allowance',
              icon: 'payments',
              isRecurring: false,
              isSemesterSmoothed: false,
              semesterTotal: 0,
              semesterMonths: 1,
              dateMs,
              dateKey: cursor,
              monthKey,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          createdCount += 1;
          lastGen = cursor;
        }

        cursor =
          item.frequency === 'weekly'
            ? addDaysToDateKey(cursor, 7)
            : computeNextMonthlyDateKey(cursor, item.dayOfMonth);
      }

      batch.update(doc(db, 'users', uid, 'recurring', item.id), {
        nextDueDateKey: cursor,
        lastGeneratedDateKey: lastGen,
        updatedAt: serverTimestamp(),
      });
    }

    if (createdCount > 0) {
      await batch.commit();
    }
    return createdCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/recurring`);
  } finally {
    recurringRunLock.delete(lockKey);
  }
}

// ---------------- Savings Goals ----------------

export async function fsSaveSavingsGoal(
  uid: string,
  goal: SavingsGoal,
  isNew: boolean,
): Promise<void> {
  const path = `users/${uid}/savingsGoals/${goal.id}`;
  try {
    const ref = doc(db, 'users', uid, 'savingsGoals', goal.id);
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        title: clampStr(goal.title, 80, 'Savings Goal'),
        targetAmount: clampNum(goal.targetAmount, 0.01, 1000000),
        currentAmount: clampNum(goal.currentAmount, 0, 1000000),
        targetDateKey: clampStrAllowEmpty(goal.targetDateKey, 10),
        icon: clampStr(goal.icon, 40, 'target'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: clampStr(goal.title, 80, 'Savings Goal'),
        targetAmount: clampNum(goal.targetAmount, 0.01, 1000000),
        currentAmount: clampNum(goal.currentAmount, 0, 1000000),
        targetDateKey: clampStrAllowEmpty(goal.targetDateKey, 10),
        icon: clampStr(goal.icon, 40, 'target'),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fsDeleteSavingsGoal(uid: string, goalId: string): Promise<void> {
  const path = `users/${uid}/savingsGoals/${goalId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savingsGoals', goalId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Split-Bill Groups, Members, Bills & Settlements ----------------

export async function fsCreateGroup(uid: string, group: SplitGroup): Promise<void> {
  const path = `users/${uid}/groups/${group.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'groups', group.id), {
      ownerId: uid,
      name: clampStr(group.name, 80, 'House Group'),
      location: clampStr(group.location, 80, 'Campus'),
      monthlyPool: clampNum(group.monthlyPool, 0, 100000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const m of group.members) {
      batch.set(doc(db, 'users', uid, 'groups', group.id, 'members', m.id), {
        ownerId: uid,
        groupId: group.id,
        name: clampStr(m.name, 60, 'Member'),
        initials: clampStr(m.initials, 8, 'M'),
        phone: clampStrAllowEmpty(m.phone, 30),
        avatarClass: clampStr(m.avatarClass, 80, 'bg-primary text-on-primary'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsAddGroupMember(
  uid: string,
  groupId: string,
  member: Housemate,
): Promise<void> {
  const path = `users/${uid}/groups/${groupId}/members/${member.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'groups', groupId, 'members', member.id), {
      ownerId: uid,
      groupId,
      name: clampStr(member.name, 60, 'Member'),
      initials: clampStr(member.initials, 8, 'M'),
      phone: clampStrAllowEmpty(member.phone, 30),
      avatarClass: clampStr(member.avatarClass, 80, 'bg-primary text-on-primary'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid, 'groups', groupId), {
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsDeleteGroupAndAllData(uid: string, groupId: string): Promise<void> {
  if (!groupId || typeof groupId !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(groupId)) {
    throw new Error('Invalid group ID.');
  }
  const groupPath = `users/${uid}/groups/${groupId}`;
  try {
    const [memberDocs, billDocs, settlementDocs] = await Promise.all([
      collectAllOwnedDocs(`${groupPath}/members`, uid),
      collectAllOwnedDocs(`${groupPath}/bills`, uid),
      collectAllOwnedDocs(`users/${uid}/settlements`, uid),
    ]);

    const refsToDelete: DocumentReference[] = [];
    memberDocs.forEach((d) => refsToDelete.push(d.ref));
    billDocs.forEach((d) => refsToDelete.push(d.ref));
    settlementDocs.forEach((d) => {
      if (d.data().groupId === groupId) {
        refsToDelete.push(d.ref);
      }
    });
    refsToDelete.push(doc(db, 'users', uid, 'groups', groupId));

    await deleteRefsInBatches(refsToDelete);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, groupPath);
  }
}

export async function fsRestoreGroupData(
  uid: string,
  snapshot: {
    group: SplitGroup;
    bills: GroupBill[];
    settlements: GroupSettlement[];
  },
): Promise<void> {
  const { group, bills, settlements } = snapshot;
  const groupPath = `users/${uid}/groups/${group.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'groups', group.id), {
      ownerId: uid,
      name: clampStr(group.name, 80, 'Group'),
      location: clampStr(group.location, 80, 'Campus'),
      monthlyPool: clampNum(group.monthlyPool, 0, 100000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const m of group.members) {
      batch.set(doc(db, 'users', uid, 'groups', group.id, 'members', m.id), {
        ownerId: uid,
        groupId: group.id,
        name: clampStr(m.name, 60, 'Member'),
        initials: clampStr(m.initials, 8, 'M'),
        phone: clampStrAllowEmpty(m.phone, 30),
        avatarClass: clampStr(m.avatarClass, 80, 'bg-primary text-on-primary'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const b of bills) {
      batch.set(doc(db, 'users', uid, 'groups', group.id, 'bills', b.id), {
        ownerId: uid,
        groupId: group.id,
        title: clampStr(b.title, 120, 'Shared Bill'),
        subtotal: clampNum(b.subtotal, 0, 100000),
        serviceCharge: clampNum(b.serviceCharge, 0, 50000),
        sst: clampNum(b.sst, 0, 50000),
        total: clampNum(b.total, 0.01, 150000),
        payerMemberId: clampStr(b.payerMemberId, 64, 'member'),
        payerName: clampStr(b.payerName, 60, 'Member'),
        splitMethod: clampStr(b.splitMethod, 30, 'Equal'),
        dateMs: b.dateMs,
        dateKey: b.dateKey,
        monthKey: b.monthKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const s of settlements) {
      batch.set(doc(db, 'users', uid, 'settlements', s.id), {
        ownerId: uid,
        groupId: s.groupId,
        billId: clampStrAllowEmpty(s.billId ?? '', 128),
        fromMemberId: clampStr(s.fromMemberId, 64, 'member'),
        fromName: clampStr(s.fromName, 60, 'Member'),
        fromInitials: clampStr(s.fromInitials, 8, 'M'),
        toMemberId: clampStr(s.toMemberId, 64, 'member'),
        toName: clampStr(s.toName, 60, 'Member'),
        toInitials: clampStr(s.toInitials, 8, 'M'),
        description: clampStr(s.description, 120, 'Shared Bill'),
        amount: clampNum(s.amount, 0, 100000),
        duitNowPhone: clampStrAllowEmpty(s.duitNowPhone, 30),
        status: s.status,
        paidVia: clampStrAllowEmpty(s.paidVia ?? '', 60),
        updatedLabel: clampStrAllowEmpty(s.updatedLabel ?? '', 60),
        dateMs: s.dateMs ?? Date.now(),
        dateKey: s.dateKey ?? getMalaysiaDateParts().dateKey,
        monthKey: s.monthKey ?? getMalaysiaDateParts().monthKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, groupPath);
  }
}

export async function fsCreateGroupBillAndSettlements(
  uid: string,
  bill: GroupBill,
  settlements: GroupSettlement[],
): Promise<void> {
  const path = `users/${uid}/groups/${bill.groupId}/bills/${bill.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'groups', bill.groupId, 'bills', bill.id), {
      ownerId: uid,
      groupId: bill.groupId,
      title: clampStr(bill.title, 120, 'Shared Bill'),
      subtotal: clampNum(bill.subtotal, 0, 100000),
      serviceCharge: clampNum(bill.serviceCharge, 0, 50000),
      sst: clampNum(bill.sst, 0, 50000),
      total: clampNum(bill.total, 0.01, 150000),
      payerMemberId: clampStr(bill.payerMemberId, 64, 'member'),
      payerName: clampStr(bill.payerName, 60, 'Member'),
      splitMethod: clampStr(bill.splitMethod, 30, 'Equal'),
      dateMs: bill.dateMs,
      dateKey: bill.dateKey,
      monthKey: bill.monthKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const s of settlements) {
      batch.set(doc(db, 'users', uid, 'settlements', s.id), {
        ownerId: uid,
        groupId: s.groupId,
        billId: clampStrAllowEmpty(s.billId ?? bill.id, 128),
        fromMemberId: clampStr(s.fromMemberId, 64, 'member'),
        fromName: clampStr(s.fromName, 60, 'Member'),
        fromInitials: clampStr(s.fromInitials, 8, 'M'),
        toMemberId: clampStr(s.toMemberId, 64, 'member'),
        toName: clampStr(s.toName, 60, 'Member'),
        toInitials: clampStr(s.toInitials, 8, 'M'),
        description: clampStr(s.description, 120, 'Shared Bill'),
        amount: clampNum(s.amount, 0, 100000),
        duitNowPhone: clampStrAllowEmpty(s.duitNowPhone, 30),
        status: s.status,
        paidVia: clampStrAllowEmpty(s.paidVia ?? '', 60),
        updatedLabel: clampStrAllowEmpty(s.updatedLabel ?? '', 60),
        dateMs: s.dateMs ?? bill.dateMs,
        dateKey: s.dateKey ?? bill.dateKey,
        monthKey: s.monthKey ?? bill.monthKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'users', uid, 'groups', bill.groupId), {
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateSettlementStatus(
  uid: string,
  settlementId: string,
  patch:
    | { status: 'pending_confirmation'; paidVia: string }
    | { status: 'settled'; updatedLabel: string },
): Promise<void> {
  const path = `users/${uid}/settlements/${settlementId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'settlements', settlementId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------- AI Insights ----------------

export async function fsSaveAiInsights(uid: string, tips: AiInsightTip[]): Promise<void> {
  const path = `users/${uid}/aiInsights`;
  try {
    const existingSnap = await getDocs(
      query(collection(db, path), where('ownerId', '==', uid), limit(10)),
    );
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const batch = writeBatch(db);
    tips.slice(0, 3).forEach((tip, index) => {
      const tipId = `tip-${index + 1}`;
      const payload = {
        icon: clampStr(tip.icon, 40, 'auto_awesome'),
        badge: clampStr(tip.badge, 40, 'Insight'),
        badgeTone:
          tip.badgeTone === 'warning' || tip.badgeTone === 'primary' ? tip.badgeTone : 'success',
        title: clampStr(tip.title, 80, 'Campus Tip'),
        description: clampStr(tip.description, 240, ''),
        order: index,
        updatedAt: serverTimestamp(),
      };
      const ref = doc(db, path, tipId);
      if (existingIds.has(tipId)) {
        batch.update(ref, payload);
      } else {
        batch.set(ref, {
          ...payload,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      }
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------- Account Wipe / Delete Account ----------------

export async function fsDeleteAllAccountData(uid: string): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    const refs: DocumentReference[] = [];
    const collections = [
      'categories',
      'expenses',
      'incomeSources',
      'commitments',
      'recurring',
      'savingsGoals',
      'settlements',
      'aiInsights',
    ];
    for (const sub of collections) {
      const docs = await collectAllOwnedDocs(`${userPath}/${sub}`, uid);
      docs.forEach((d) => refs.push(d.ref));
    }

    const groupDocs = await collectAllOwnedDocs(`${userPath}/groups`, uid);
    for (const grpDoc of groupDocs) {
      const [memberDocs, billDocs] = await Promise.all([
        collectAllOwnedDocs(`${userPath}/groups/${grpDoc.id}/members`, uid),
        collectAllOwnedDocs(`${userPath}/groups/${grpDoc.id}/bills`, uid),
      ]);
      memberDocs.forEach((d) => refs.push(d.ref));
      billDocs.forEach((d) => refs.push(d.ref));
      refs.push(grpDoc.ref);
    }

    refs.push(doc(db, 'users', uid, 'private', 'info'));
    refs.push(doc(db, 'users', uid));

    await deleteRefsInBatches(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}
````

### FILE: src/i18n.ts

````ts
import type { Language } from './types';

export const translations = {
  en: {
    brand: 'SiswaBajet',
    nav_dashboard: 'Dashboard',
    nav_expenses: 'Expenses',
    nav_groups: 'Groups',
    nav_insights: 'Insights',
    nav_profile: 'Settings',
    quick_add: 'Add Expense',
    campus_badge: 'Built for Malaysian Campus Life',
    auth_headline: 'Make your allowance last the whole month.',
    auth_subtitle:
      'Track PTPTN, JPA, MARA & family allowance, know your daily safe-to-spend balance at a glance, and split housemate bills without the awkwardness.',
    feat1_title: 'Daily Safe-to-Spend',
    feat1_desc:
      'One clear RM number every morning so you never guess if you can afford that extra teh tarik.',
    feat2_title: 'Malaysian Bill Math',
    feat2_desc:
      'Split mamak suppers, Grab rides, and Unifi bills fairly—including SST & service charge.',
    feat3_title: 'Offline-Ready PWA',
    feat3_desc:
      'Log expenses even without campus Wi-Fi. Everything syncs automatically when you reconnect.',
    trusted_note: 'Built for students across UiTM, UM, UTM, UKM & USM',
    tab_signin: 'Sign In',
    tab_signup: 'Create Account',
    signin_heading: 'Welcome back, Siswa!',
    signin_sub: 'Sign in to check your safe-to-spend balance.',
    signup_heading: 'Start your calm campus budget',
    signup_sub: 'Create your free SiswaBajet account in seconds.',
    full_name: 'Full Name',
    student_email: 'Student Email',
    password: 'Password',
    forgot_password: 'Forgot password?',
    continue_google: 'Continue with Google',
    semester_tip: 'Campus Tip',
    daily_safe: 'Daily Safe-to-Spend',
    on_track: 'On track',
    watch_pace: 'Watch pace',
    left_today: 'Left today',
    month_progress: 'Month progress',
    income: 'Income',
    commitments: 'Commitments',
    spent: 'Spent',
    remaining: 'Balance',
    view_groups: 'View Groups',
    recent_expenses: 'Recent Expenses',
    see_all: 'See all',
    amount: 'Amount',
    category: 'Category',
    payment_method: 'Payment Method',
    description: 'Note',
    date: 'Date',
    one_off_label: 'One-off purchase (Exclude from daily average)',
    save_expense: 'Save Expense',
    all_expenses: 'Transactions',
    search_expenses: 'Search notes, category, or method...',
    active_group: 'Active Group',
    monthly_pool: 'Monthly pool',
    balances_subtitle: 'Clear, stress-free split-bill tracking for your housemates.',
    settlement_history: 'Settlement History',
    add_split_bill: 'Add Split Bill',
    net_balance: 'Net Balance',
    action_needed: 'Action needed',
    all_settled: 'All settled',
    you_owe: 'You owe',
    next_due_date: 'Track every ringgit clearly with your group.',
    who_pays_whom: 'Who pays whom',
    pending_settlements: 'pending settlements',
    copy: 'Copy',
    copied: 'Copied',
    record_payment: 'Mark as Paid',
    whatsapp_reminder: 'WhatsApp Reminder',
    pending_confirmation: 'Pending confirmation',
    mark_confirmed: 'Confirm Received',
    split_bill_title: 'Add Bill',
    back_to_group: 'Back to',
    step_details: 'Details',
    step_paid_by: 'Paid By',
    step_split: 'Split',
    step_review: 'Review',
    malaysian_charges: 'Malaysian Charges Editor',
    service_charge: 'Service Charge 10%',
    sst_charge: 'SST 6%',
    cash_rounding: '5-sen cash rounding',
    split_method: 'Split Method',
    balanced: 'Balanced',
    unbalanced: 'Unbalanced',
    review_and_save: 'Review & Save',
    back: 'Back',
    insights_ai: 'Reports & Insights',
    insights_subtitle: 'Calm, clear breakdown of your campus spending',
    cat_breakdown: 'Category Breakdown',
    cat_subtitle: 'Where your ringgit went this month',
    total_spent: 'Total Spent',
    ai_insights_title: 'Smart Campus Insights',
    ai_insights_sub: 'Instant breakdown + optional Gemini AI coaching',
    refresh_ai: 'Generate AI Tips',
    ask_ai_assistant: 'Ask AI Assistant',
    scan_receipt: 'Scan Receipt',
    income_budget: 'Settings & Budget',
    monthly_net_free: 'Monthly Net Free-to-Spend',
    income_sources: 'Income Tracking',
    fixed_commitments: 'Fixed Commitments',
    savings_goal: 'Savings Goals',
    saved_this_month: 'Saved so far',
    add: 'Add',
    sign_out: 'Sign Out',
    back_to_this_month: 'Back to this month',
    delete_group: 'Delete group',
    delete_group_confirm:
      'Delete this group? All bills and records in this group will be permanently deleted.',
    undo: 'Undo',
  },
  bm: {
    brand: 'SiswaBajet',
    nav_dashboard: 'Papan Pemuka',
    nav_expenses: 'Transaksi',
    nav_groups: 'Kumpulan',
    nav_insights: 'Laporan',
    nav_profile: 'Tetapan',
    quick_add: 'Tambah Belanja',
    campus_badge: 'Dibina untuk Kehidupan Kampus Malaysia',
    auth_headline: 'Pastikan elaun anda cukup sepanjang bulan.',
    auth_subtitle:
      'Jejak elaun PTPTN, JPA, MARA & keluarga, ketahui baki selamat dibelanja harian sekilas pandang, dan kongsi bil rumah sewa tanpa segan.',
    feat1_title: 'Selamat Dibelanja Harian',
    feat1_desc:
      'Satu angka RM yang jelas setiap pagi supaya anda tidak perlu meneka sama ada mampu tambah teh tarik.',
    feat2_title: 'Kiraan Bil Malaysia',
    feat2_desc:
      'Bahagi bil mamak, tambang Grab, dan Unifi secara adil—termasuk SST & caj perkhidmatan.',
    feat3_title: 'PWA Sedia Luar Talian',
    feat3_desc:
      'Rekod belanja walaupun tanpa Wi-Fi kampus. Semua data disegerakkan apabila kembali dalam talian.',
    trusted_note: 'Dibina untuk pelajar UiTM, UM, UTM, UKM & USM',
    tab_signin: 'Log Masuk',
    tab_signup: 'Daftar Akaun',
    signin_heading: 'Selamat kembali, Siswa!',
    signin_sub: 'Log masuk untuk menyemak baki selamat dibelanja anda.',
    signup_heading: 'Mulakan bajet kampus yang tenang',
    signup_sub: 'Cipta akaun SiswaBajet percuma anda dalam beberapa saat.',
    full_name: 'Nama Penuh',
    student_email: 'Emel Pelajar',
    password: 'Kata Laluan',
    forgot_password: 'Lupa kata laluan?',
    continue_google: 'Teruskan dengan Google',
    semester_tip: 'Tip Kampus',
    daily_safe: 'Selamat Dibelanja Harian',
    on_track: 'Di landasan',
    watch_pace: 'Perhatikan rentak',
    left_today: 'Baki hari ini',
    month_progress: 'Kemajuan bulan',
    income: 'Pendapatan',
    commitments: 'Komitmen',
    spent: 'Dibelanja',
    remaining: 'Baki',
    view_groups: 'Lihat Kumpulan',
    recent_expenses: 'Perbelanjaan Terkini',
    see_all: 'Lihat semua',
    amount: 'Jumlah',
    category: 'Kategori',
    payment_method: 'Kaedah Bayaran',
    description: 'Nota',
    date: 'Tarikh',
    one_off_label: 'Belian sekali sahaja (Kecuali dari purata harian)',
    save_expense: 'Simpan Belanja',
    all_expenses: 'Transaksi',
    search_expenses: 'Cari nota, kategori atau kaedah...',
    active_group: 'Kumpulan Aktif',
    monthly_pool: 'Dana bulanan',
    balances_subtitle: 'Penjejakan bil kongsi yang jelas dan tenang untuk rakan serumah.',
    settlement_history: 'Sejarah Bayaran',
    add_split_bill: 'Tambah Bil Kongsi',
    net_balance: 'Baki Bersih',
    action_needed: 'Tindakan diperlukan',
    all_settled: 'Semua selesai',
    you_owe: 'Anda berhutang',
    next_due_date: 'Jejak setiap ringgit dengan jelas bersama kumpulan.',
    who_pays_whom: 'Siapa bayar siapa',
    pending_settlements: 'bayaran tertunda',
    copy: 'Salin',
    copied: 'Disalin',
    record_payment: 'Tandakan Sudah Bayar',
    whatsapp_reminder: 'Peringatan WhatsApp',
    pending_confirmation: 'Menunggu pengesahan',
    mark_confirmed: 'Sahkan Diterima',
    split_bill_title: 'Tambah Bil',
    back_to_group: 'Kembali ke',
    step_details: 'Butiran',
    step_paid_by: 'Dibayar Oleh',
    step_split: 'Bahagi',
    step_review: 'Semak',
    malaysian_charges: 'Editor Caj Malaysia',
    service_charge: 'Caj Perkhidmatan 10%',
    sst_charge: 'SST 6%',
    cash_rounding: 'Pembundaran tunai 5-sen',
    split_method: 'Kaedah Bahagi',
    balanced: 'Seimbang',
    unbalanced: 'Tidak Seimbang',
    review_and_save: 'Semak & Simpan',
    back: 'Kembali',
    insights_ai: 'Laporan & Analitik',
    insights_subtitle: 'Ringkasan tenang & jelas perbelanjaan kampus anda',
    cat_breakdown: 'Pecahan Kategori',
    cat_subtitle: 'Ke mana wang anda dibelanjakan bulan ini',
    total_spent: 'Jumlah Belanja',
    ai_insights_title: 'Analitik Pintar Kampus',
    ai_insights_sub: 'Ringkasan segera + tip Gemini AI pilihan',
    refresh_ai: 'Jana Tip AI',
    ask_ai_assistant: 'Tanya Pembantu AI',
    scan_receipt: 'Imbas Resit',
    income_budget: 'Tetapan & Bajet',
    monthly_net_free: 'Baki Bersih Bulanan Bebas Belanja',
    income_sources: 'Penjejakan Pendapatan',
    fixed_commitments: 'Komitmen Tetap',
    savings_goal: 'Sasaran Simpanan',
    saved_this_month: 'Disimpan setakat ini',
    add: 'Tambah',
    sign_out: 'Log Keluar',
    back_to_this_month: 'Kembali ke bulan ini',
    delete_group: 'Padam kumpulan',
    delete_group_confirm:
      'Padam kumpulan ini? Semua bil dan rekod dalam kumpulan ini akan dipadam.',
    undo: 'Buat asal',
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

export function t(lang: Language, key: TranslationKey): string {
  return translations[lang][key] ?? translations.en[key];
}

export function translateCategory(lang: Language, cat: string, nameBm?: string): string {
  if (lang === 'en') {
    if (cat === 'Makan') return 'Makan (Food)';
    if (cat === 'Sewa') return 'Sewa (Rent)';
    if (cat === 'Utiliti') return 'Utiliti (Utilities)';
    if (cat === 'Belajar') return 'Belajar (Study)';
    if (cat === 'Hiburan') return 'Hiburan (Leisure)';
    if (cat === 'Kesihatan') return 'Kesihatan (Health)';
    if (cat === 'Lain-lain') return 'Lain-lain (Others)';
    return cat;
  }
  if (nameBm) return nameBm;
  switch (cat) {
    case 'Food & Drink':
    case 'Groceries':
      return 'Makan';
    case 'Transport':
      return 'Pengangkutan';
    case 'Utilities':
      return 'Utiliti';
    default:
      return cat;
  }
}
````

### FILE: src/imageUtils.ts

````ts
/**
 * Phone photos are often 3-10 MB, which is larger than what the server accepts.
 * Downscale and re-encode as JPEG in the browser before uploading.
 */
export async function fileToResizedDataUrl(
  file: File,
  maxSide = 1600,
  maxBytes = 3_000_000,
): Promise<{ dataUrl: string; mimeType: 'image/jpeg' }> {
  const source = await loadBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser cannot process images.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source.image, 0, 0, width, height);
  if ('close' in source.image && typeof source.image.close === 'function') {
    source.image.close();
  }

  let quality = 0.85;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  // base64 is ~4/3 the size of the binary data
  while (dataUrl.length * 0.75 > maxBytes && quality > 0.4) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return { dataUrl, mimeType: 'image/jpeg' };
}

async function loadBitmap(
  file: File,
): Promise<{ image: CanvasImageSource & { close?: () => void }; width: number; height: number }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { image: bmp, width: bmp.width, height: bmp.height };
    } catch {
      // fall through to <img> decoding
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read this image.'));
      el.src = url;
    });
    return { image: img, width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}
````

### FILE: src/index.css

````css
@import "tailwindcss";

@theme {
  --font-sans: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;

  --color-on-primary-fixed: #00201d;
  --color-on-primary-fixed-variant: #005049;
  --color-on-tertiary-fixed: #370e00;
  --color-on-secondary-fixed: #2a1700;
  --color-on-background: #0b1c30;
  --color-surface-dim: #cbdbf5;
  --color-surface-container-lowest: #ffffff;
  --color-surface-container-low: #eff4ff;
  --color-surface-container-high: #dce9ff;
  --color-surface-bright: #f8f9ff;
  --color-surface-container: #e5eeff;
  --color-surface-variant: #d3e4fe;
  --color-on-surface: #0b1c30;
  --color-on-secondary: #ffffff;
  --color-secondary-fixed: #ffddb8;
  --color-inverse-primary: #6bd8cb;
  --color-on-surface-variant: #3d4947;
  --color-primary-container: #008378;
  --color-outline: #6d7a77;
  --color-error-container: #ffdad6;
  --color-surface: #f8f9ff;
  --color-tertiary-fixed: #ffdbce;
  --color-surface-container-highest: #d3e4fe;
  --color-outline-variant: #bcc9c6;
  --color-on-primary-container: #f4fffc;
  --color-primary: #00685f;
  --color-primary-fixed-dim: #6bd8cb;
  --color-on-tertiary: #ffffff;
  --color-tertiary-fixed-dim: #ffb59a;
  --color-inverse-on-surface: #eaf1ff;
  --color-on-error: #ffffff;
  --color-surface-tint: #006a61;
  --color-tertiary: #924628;
  --color-secondary-container: #fea619;
  --color-on-error-container: #93000a;
  --color-on-primary: #ffffff;
  --color-danger: #E11D48;
  --color-secondary: #855300;
  --color-on-tertiary-fixed-variant: #773215;
  --color-success: #059669;
  --color-inverse-surface: #213145;
  --color-warning: #D97706;
  --color-secondary-fixed-dim: #ffb95f;
  --color-background: #f8f9ff;
  --color-error: #ba1a1a;
  --color-on-secondary-fixed-variant: #653e00;
  --color-tertiary-container: #b05e3d;
  --color-on-secondary-container: #684000;
  --color-primary-fixed: #89f5e7;
  --color-on-tertiary-container: #fffbff;
}

/* Dark mode theme token overrides */
html.dark {
  color-scheme: dark;
  --color-surface: #0b1420;
  --color-background: #0b1420;
  --color-surface-bright: #121e2e;
  --color-surface-dim: #070e17;
  --color-surface-container-lowest: #111c2b;
  --color-surface-container-low: #162336;
  --color-surface-container: #1b2b41;
  --color-surface-container-high: #22354f;
  --color-surface-container-highest: #293f5d;
  --color-surface-variant: #253852;
  --color-on-surface: #eaf1ff;
  --color-on-background: #eaf1ff;
  --color-on-surface-variant: #9db0c7;
  --color-outline: #7c90a6;
  --color-outline-variant: #2d4059;
  --color-primary: #4fd1c5;
  --color-primary-container: #008378;
  --color-on-primary: #042420;
  --color-on-primary-container: #f4fffc;
  --color-primary-fixed: #0d3f3a;
  --color-primary-fixed-dim: #2b6b63;
  --color-on-primary-fixed: #b8fbf2;
  --color-on-primary-fixed-variant: #7dece0;
  --color-secondary-fixed: #3d2a0d;
  --color-secondary-fixed-dim: #5e4114;
  --color-on-secondary-fixed: #ffddb8;
  --color-on-secondary-fixed-variant: #ffc678;
  --color-on-secondary-container: #ffddb8;
  --color-tertiary-fixed: #3f2014;
  --color-on-tertiary-fixed-variant: #ffb59a;
  --color-error-container: #4a1419;
  --color-on-error-container: #ffdad6;
  --color-danger: #fb7185;
  --color-success: #34d399;
  --color-warning: #fbbf24;
  --color-inverse-surface: #eaf1ff;
  --color-inverse-on-surface: #0b1420;
}

@layer base {
  body {
    font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
    color: var(--color-on-surface);
    background-color: var(--color-surface);
    -webkit-font-smoothing: antialiased;
  }
}

.material-symbols-outlined {
  font-variation-settings: 'FILL' 0, 'wght' 500, 'GRAD' 0, 'opsz' 24;
  user-select: none;
}

.material-symbols-filled {
  font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24;
  user-select: none;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

.glass-card {
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.65);
  box-shadow: 0 8px 24px -4px rgba(15, 23, 42, 0.06);
}

html.dark .glass-card {
  background: rgba(17, 28, 43, 0.78);
  border: 1px solid rgba(79, 209, 197, 0.14);
  box-shadow: 0 8px 24px -4px rgba(0, 0, 0, 0.35);
}

.glass-sidebar {
  background: rgba(255, 255, 255, 0.84);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-right: 1px solid rgba(188, 201, 198, 0.35);
  box-shadow: 4px 0 24px -4px rgba(15, 23, 42, 0.04);
}

html.dark .glass-sidebar {
  background: rgba(13, 22, 34, 0.88);
  border-right: 1px solid rgba(45, 64, 89, 0.55);
  box-shadow: 4px 0 24px -4px rgba(0, 0, 0, 0.35);
}

.ambient-canvas {
  background:
    radial-gradient(circle at 12% 18%, rgba(137, 245, 231, 0.32) 0%, transparent 42%),
    radial-gradient(circle at 88% 12%, rgba(211, 228, 254, 0.55) 0%, transparent 45%),
    radial-gradient(circle at 75% 85%, rgba(107, 216, 203, 0.22) 0%, transparent 48%),
    #f8f9ff;
}

html.dark .ambient-canvas {
  background:
    radial-gradient(circle at 12% 18%, rgba(0, 131, 120, 0.18) 0%, transparent 44%),
    radial-gradient(circle at 88% 12%, rgba(34, 53, 79, 0.45) 0%, transparent 48%),
    radial-gradient(circle at 75% 85%, rgba(79, 209, 197, 0.1) 0%, transparent 50%),
    #0b1420;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}

/* Keyboard accessibility: always show where focus is. */
:where(button, a, input, select, textarea, summary, [role='button']):focus-visible {
  outline: 2px solid var(--color-primary, #00685f);
  outline-offset: 2px;
}
````

### FILE: src/main.tsx

````tsx
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
````

### FILE: src/store.test.ts

````ts
import { describe, expect, it } from 'vitest';
import {
  addDaysToDateKey,
  computeCarryOver,
  computeMetrics,
  computeNextMonthlyDateKey,
  DEFAULT_REMINDER_PREFS,
  EMPTY_STATE,
  getDaysInMonth,
  getMalaysiaDateParts,
  msUntilNextMalaysiaMidnight,
  shiftMonthKey,
  validateAmountInput,
} from './store';
import type { AppState, Expense } from './types';

function expense(monthKey: string, amount: number, day = 10): Expense {
  const dateKey = `${monthKey}-${String(day).padStart(2, '0')}`;
  return {
    id: `${dateKey}-${amount}`,
    description: 'test',
    amount,
    category: 'Makan',
    paymentMethod: 'Cash',
    dateLabel: dateKey,
    dateMs: Date.parse(`${dateKey}T12:00:00+08:00`),
    dateKey,
    monthKey,
    isToday: false,
    isOneOff: false,
    createdAt: 0,
  };
}

function stateWith(partial: Partial<AppState>, allowance = 500, carryOver = true): AppState {
  return {
    ...EMPTY_STATE,
    user: {
      ...EMPTY_STATE.user,
      monthlyAllowance: allowance,
      carryOverEnabled: carryOver,
      reminderPrefs: { ...DEFAULT_REMINDER_PREFS },
    },
    ...partial,
  };
}

describe('date helpers (Asia/Kuala_Lumpur)', () => {
  it('knows leap years and month lengths', () => {
    expect(getDaysInMonth(2028, 2)).toBe(29);
    expect(getDaysInMonth(2027, 2)).toBe(28);
    expect(getDaysInMonth(2026, 12)).toBe(31);
    expect(getDaysInMonth(2026, 4)).toBe(30);
  });

  it('rolls December into January', () => {
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
    expect(shiftMonthKey('2027-01', -1)).toBe('2026-12');
    expect(addDaysToDateKey('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('uses Malaysia time, not UTC', () => {
    // 16:00 UTC on Dec 31 is already Jan 1 00:00 in Malaysia (UTC+8)
    const p = getMalaysiaDateParts(new Date('2026-12-31T16:00:00Z'));
    expect(p.dateKey).toBe('2027-01-01');
    expect(p.monthKey).toBe('2027-01');
    expect(p.hour).toBe(0);
  });

  it('clamps monthly recurring dates to the end of short months', () => {
    expect(computeNextMonthlyDateKey('2027-01-31', 31)).toBe('2027-02-28');
    expect(computeNextMonthlyDateKey('2027-02-28', 31)).toBe('2027-03-31');
    expect(computeNextMonthlyDateKey('2028-01-31', 31)).toBe('2028-02-29');
  });

  it('schedules the refresh just after Malaysia midnight', () => {
    // 23:59:00 MYT -> 60s to midnight + 2s buffer
    expect(msUntilNextMalaysiaMidnight(new Date('2026-12-07T15:59:00Z'))).toBe(62_000);
  });
});

describe('validateAmountInput', () => {
  it('rejects empty, zero, and bad formats', () => {
    expect(validateAmountInput('', 'en').valid).toBe(false);
    expect(validateAmountInput('0', 'en').valid).toBe(false);
    expect(validateAmountInput('12.555', 'en').valid).toBe(false);
    expect(validateAmountInput('abc', 'en').valid).toBe(false);
    expect(validateAmountInput('100001', 'en').valid).toBe(false);
  });
  it('accepts normal amounts', () => {
    expect(validateAmountInput('12.5', 'en')).toMatchObject({ valid: true, value: 12.5 });
    expect(validateAmountInput('0.01', 'en').valid).toBe(true);
  });
});

describe('computeCarryOver (cumulative)', () => {
  const base = { expenses: [expense('2026-10', 200)] };

  it('keeps balance from quiet months', () => {
    // Oct: 500 - 200 = 300 ; Nov (no spending): 300 + 500 = 800 -> carried into Dec
    expect(computeCarryOver(stateWith(base), '2026-12', '2026-12')).toBe(800);
  });

  it('is zero when disabled or when there is no earlier activity', () => {
    expect(computeCarryOver(stateWith(base, 500, false), '2026-12', '2026-12')).toBe(0);
    expect(computeCarryOver(stateWith(base), '2026-10', '2026-12')).toBe(0);
    expect(computeCarryOver(stateWith({}), '2026-12', '2026-12')).toBe(0);
  });

  it('never carries a negative balance', () => {
    const s = stateWith({ expenses: [expense('2026-10', 900)] });
    expect(computeCarryOver(s, '2026-11', '2026-12')).toBe(0);
  });

  it('does not keep piling up allowance into future months', () => {
    const s = stateWith({ expenses: [expense('2026-10', 200), expense('2026-12', 100)] });
    // Oct 300, Nov 800, Dec 800+500-100 = 1200. Feb 2027 inherits Dec only (not Jan).
    expect(computeCarryOver(s, '2027-02', '2026-12')).toBe(1200);
  });
});

describe('computeMetrics', () => {
  it('splits the remaining budget over the days left (inclusive of today)', () => {
    const s = stateWith({}, 600, false);
    const m = computeMetrics(s, '2026-12', new Date('2026-12-07T04:00:00Z'));
    expect(m.daysInMonth).toBe(31);
    expect(m.daysLeft).toBe(25);
    expect(m.dailySafeToSpend).toBeCloseTo(24, 5);
  });

  it('handles a leap-year February', () => {
    const s = stateWith({}, 580, false);
    const m = computeMetrics(s, '2028-02', new Date('2028-02-01T04:00:00Z'));
    expect(m.daysInMonth).toBe(29);
    expect(m.dailySafeToSpend).toBeCloseTo(20, 5);
  });

  it('includes cumulative carry-over in the total income', () => {
    const s = stateWith({ expenses: [expense('2026-10', 200)] });
    const m = computeMetrics(s, '2026-12', new Date('2026-12-07T04:00:00Z'));
    expect(m.carryOverAmount).toBe(800);
    expect(m.totalIncome).toBe(1300);
  });
});
````

### FILE: src/store.ts

````ts
import type {
  AppAlert,
  AppState,
  CategoryBudget,
  Expense,
  Language,
  PaymentMethod,
  ReminderPreferences,
} from './types';

export const STORAGE_KEY = 'siswabajet_prefs_v3';

export const DEFAULT_REMINDER_PREFS: ReminderPreferences = {
  budget80: true,
  overDailyLimit: true,
  monthEnd3Days: true,
  unpaidSplitBill: true,
  recurringTomorrow: true,
};

export const DEFAULT_CATEGORIES: CategoryBudget[] = [
  {
    id: 'cat-makan',
    name: 'Makan',
    nameBm: 'Makan',
    icon: 'utensils',
    color: '#00685f',
    monthlyBudget: 0,
    isDefault: true,
    order: 0,
  },
  {
    id: 'cat-transport',
    name: 'Transport',
    nameBm: 'Pengangkutan',
    icon: 'bus',
    color: '#fea619',
    monthlyBudget: 0,
    isDefault: true,
    order: 1,
  },
  {
    id: 'cat-sewa',
    name: 'Sewa',
    nameBm: 'Sewa',
    icon: 'home',
    color: '#008378',
    monthlyBudget: 0,
    isDefault: true,
    order: 2,
  },
  {
    id: 'cat-utiliti',
    name: 'Utiliti',
    nameBm: 'Utiliti',
    icon: 'zap',
    color: '#924628',
    monthlyBudget: 0,
    isDefault: true,
    order: 3,
  },
  {
    id: 'cat-belajar',
    name: 'Belajar',
    nameBm: 'Belajar',
    icon: 'book-open',
    color: '#2563eb',
    monthlyBudget: 0,
    isDefault: true,
    order: 4,
  },
  {
    id: 'cat-hiburan',
    name: 'Hiburan',
    nameBm: 'Hiburan',
    icon: 'gamepad-2',
    color: '#7c3aed',
    monthlyBudget: 0,
    isDefault: true,
    order: 5,
  },
  {
    id: 'cat-kesihatan',
    name: 'Kesihatan',
    nameBm: 'Kesihatan',
    icon: 'heart-pulse',
    color: '#e11d48',
    monthlyBudget: 0,
    isDefault: true,
    order: 6,
  },
  {
    id: 'cat-lain',
    name: 'Lain-lain',
    nameBm: 'Lain-lain',
    icon: 'ellipsis',
    color: '#475569',
    monthlyBudget: 0,
    isDefault: true,
    order: 7,
  },
];

export const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'DuitNow', 'TNG eWallet', 'Card', 'Bank'];

export const EMPTY_STATE: AppState = {
  isAuthenticated: false,
  profileLoaded: false,
  lang: 'en',
  user: {
    name: 'Siswa User',
    firstName: 'Siswa',
    email: '',
    campus: 'UiTM Shah Alam',
    paydayDay: 1,
    monthlyAllowance: 0,
    carryOverEnabled: true,
    onboardingCompleted: false,
    theme: 'light',
    reminderPrefs: { ...DEFAULT_REMINDER_PREFS },
    isGuest: false,
  },
  categories: DEFAULT_CATEGORIES,
  expenses: [],
  incomeSources: [],
  commitments: [],
  recurringItems: [],
  savingsGoals: [],
  savingsGoal: 0,
  savedThisMonth: 0,
  groups: [],
  activeGroupId: '',
  groupBills: [],
  settlements: [],
  aiTips: [],
  monthlyTrendHistory: [],
};

// ---------------- Malaysia (Asia/Kuala_Lumpur) Date Helpers ----------------

export interface MalaysiaDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number;
  minute: number;
  second: number;
  dayOfWeek: number; // 0..6 (Sun..Sat)
  dateKey: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
}

export function getMalaysiaDateParts(date: Date = new Date()): MalaysiaDateParts {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hour12: false,
  });
  const parts = fmt.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const year = Number(map.year || 2026);
  const month = Number(map.month || 1);
  const day = Number(map.day || 1);
  const hour = Number(map.hour === '24' ? 0 : map.hour || 0);
  const minute = Number(map.minute || 0);
  const second = Number(map.second || 0);
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dayOfWeek = weekdayMap[map.weekday || 'Mon'] ?? 1;
  const pad = (n: number) => String(n).padStart(2, '0');
  const dateKey = `${year}-${pad(month)}-${pad(day)}`;
  const monthKey = `${year}-${pad(month)}`;
  return { year, month, day, hour, minute, second, dayOfWeek, dateKey, monthKey };
}

export function msUntilNextMalaysiaMidnight(now: Date = new Date()): number {
  const p = getMalaysiaDateParts(now);
  const elapsedTodayMs = ((p.hour * 60 + p.minute) * 60 + p.second) * 1000;
  const msInDay = 24 * 60 * 60 * 1000;
  return Math.max(2000, msInDay - elapsedTodayMs + 2000);
}

export function getDaysInMonth(year: number, month1to12: number): number {
  return new Date(Date.UTC(year, month1to12, 0)).getUTCDate();
}

export function parseMonthKey(monthKey: string): { year: number; month: number } {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) {
    const now = getMalaysiaDateParts();
    return { year: now.year, month: now.month };
  }
  return { year: y, month: m };
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const { year, month } = parseMonthKey(monthKey);
  const d = new Date(Date.UTC(year, month - 1 + deltaMonths, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function computeNextMonthlyDateKey(dateKey: string, dayOfMonth: number): string {
  const [y, m] = dateKey.split('-').map(Number);
  const nextMonthDate = new Date(Date.UTC(y, m, 1)); // month is 1-based so m is next month in 0-based
  const ny = nextMonthDate.getUTCFullYear();
  const nm = nextMonthDate.getUTCMonth() + 1;
  const maxDays = getDaysInMonth(ny, nm);
  const clampedDay = Math.max(1, Math.min(maxDays, dayOfMonth));
  return `${ny}-${String(nm).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export function dateKeyToMs(dateKey: string): number {
  const parsed = Date.parse(`${dateKey}T12:00:00+08:00`);
  return Number.isFinite(parsed) ? parsed : Date.now();
}

export function formatMalaysiaHeaderDate(lang: Language, now: Date = new Date()): string {
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
}

export function formatMonthYearLabel(monthKey: string, lang: Language): string {
  const { year, month } = parseMonthKey(monthKey);
  const d = new Date(Date.UTC(year, month - 1, 15));
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function getShortMonthFromKey(monthKey: string, lang: Language): string {
  const { year, month } = parseMonthKey(monthKey);
  const d = new Date(Date.UTC(year, month - 1, 15));
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    month: 'short',
  }).format(d);
}

export function formatGroupDateHeading(
  dateKey: string,
  todayKey: string,
  yesterdayKey: string,
  lang: Language,
): string {
  if (dateKey === todayKey) return lang === 'bm' ? 'Hari Ini' : 'Today';
  if (dateKey === yesterdayKey) return lang === 'bm' ? 'Semalam' : 'Yesterday';
  const ms = dateKeyToMs(dateKey);
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export function formatShortDate(dateKey: string, lang: Language): string {
  const ms = dateKeyToMs(dateKey);
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export function getDynamicGreeting(lang: Language, now: Date = new Date()): string {
  const { hour } = getMalaysiaDateParts(now);
  if (lang === 'bm') {
    if (hour < 12) return 'Selamat pagi';
    if (hour < 18) return 'Selamat petang';
    return 'Selamat malam';
  }
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function getMonthLabel(lang: Language): string {
  return formatMonthYearLabel(getMalaysiaDateParts().monthKey, lang);
}

export function getShortMonth(lang: Language, offsetMonths = 0): string {
  const key = shiftMonthKey(getMalaysiaDateParts().monthKey, offsetMonths);
  return getShortMonthFromKey(key, lang);
}

// ---------------- Formatting & Validation Helpers ----------------

export function formatRM(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `RM ${safe.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function validateAmountInput(
  raw: string,
  lang: Language,
  options?: { allowZero?: boolean; max?: number },
): { valid: boolean; value: number; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      value: 0,
      error: lang === 'bm' ? 'Sila masukkan jumlah dalam RM.' : 'Please enter an amount in RM.',
    };
  }
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return {
      valid: false,
      value: 0,
      error:
        lang === 'bm'
          ? 'Gunakan nombor sah dengan maksimum 2 tempat perpuluhan.'
          : 'Enter a valid number with up to 2 decimal places.',
    };
  }
  const num = Number.parseFloat(trimmed);
  const allowZero = Boolean(options?.allowZero);
  if (!Number.isFinite(num) || (allowZero ? num < 0 : num <= 0)) {
    return {
      valid: false,
      value: 0,
      error:
        lang === 'bm'
          ? 'Jumlah mestilah lebih daripada RM 0.00.'
          : 'Amount must be greater than RM 0.00.',
    };
  }
  const max = options?.max ?? 100000;
  if (num > max) {
    return {
      valid: false,
      value: 0,
      error:
        lang === 'bm'
          ? `Jumlah maksimum ialah ${formatRM(max)}.`
          : `Maximum amount is ${formatRM(max)}.`,
    };
  }
  return { valid: true, value: Math.round(num * 100) / 100 };
}

export function sanitizeDecimalDraft(next: string): string {
  const cleaned = next.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
  }
  if (parts.length === 2) {
    return `${parts[0]}.${parts[1].slice(0, 2)}`;
  }
  return cleaned;
}

export function normalizeCategoryName(cat: string): string {
  if (cat === 'Food & Drink' || cat === 'Groceries') return 'Makan';
  if (cat === 'Utilities') return 'Utiliti';
  return cat;
}

export function normalizePaymentMethod(pm: string): PaymentMethod {
  if (pm === 'DuitNow QR') return 'DuitNow';
  if (pm === 'Debit Card') return 'Card';
  if (pm === 'Cash' || pm === 'DuitNow' || pm === 'TNG eWallet' || pm === 'Card' || pm === 'Bank') {
    return pm;
  }
  return 'DuitNow';
}

// ---------------- Local Preferences Persistence ----------------

export function loadLocalPrefs(): { lang: Language; theme: 'light' | 'dark' } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('siswabajet_prefs_v2');
    if (!raw) return { lang: 'en', theme: 'light' };
    const parsed = JSON.parse(raw) as { lang?: Language; theme?: 'light' | 'dark' };
    return {
      lang: parsed.lang === 'bm' ? 'bm' : 'en',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return { lang: 'en', theme: 'light' };
  }
}

export function loadPreferredLang(): Language {
  return loadLocalPrefs().lang;
}

export function savePreferredLang(lang: Language, theme?: 'light' | 'dark'): void {
  try {
    const current = loadLocalPrefs();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ lang, theme: theme ?? current.theme }));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveLocalPrefs(lang: Language, theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ lang, theme }));
  } catch {
    // Ignore
  }
}

// ---------------- Budget & Monthly Metrics ----------------

export interface MonthlyBudgetMetrics {
  selectedMonthKey: string;
  isCurrentMonth: boolean;
  isPastMonth: boolean;
  daysInMonth: number;
  daysLeft: number;
  monthProgressPct: number;
  baseAllowance: number;
  monthIncomeEntries: number;
  carryOverAmount: number;
  totalIncome: number;
  totalCommitments: number;
  monthlySavingsAllocated: number;
  totalSpent: number;
  spentToday: number;
  remaining: number;
  netFreeToSpend: number;
  dailySafeToSpend: number;
  leftToday: number;
  categoryTotals: Record<string, number>;
  totalOwed: number;
  activeSettlementsCount: number;
  monthExpenses: Expense[];
}

function computeMonthIncomeTotal(state: AppState, monthKey: string): number {
  const fromSources = state.incomeSources.reduce((acc, s) => {
    if (s.isRecurring || s.monthKey === 'recurring' || !s.monthKey) {
      return acc + s.monthlyAmount;
    }
    return s.monthKey === monthKey ? acc + s.monthlyAmount : acc;
  }, 0);
  // If user configured monthlyAllowance during onboarding and hasn't created recurring incomeSources matching it, include base allowance
  return fromSources > 0 ? fromSources : state.user.monthlyAllowance || 0;
}

const MAX_CARRY_OVER_MONTHS = 36;

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Cumulative carry-over into `selectedMonthKey`.
 * Walks forward from the first month that has activity, so a balance left over in
 * January still counts in March even if February was quiet. Never looks past the
 * current month (future months inherit whatever the current month ends with).
 */
export function computeCarryOver(
  state: AppState,
  selectedMonthKey: string,
  currentMonthKey: string = getMalaysiaDateParts().monthKey,
): number {
  if (!state.user.carryOverEnabled) return 0;

  let earliest: string | null = null;
  for (const e of state.expenses) {
    if (e.monthKey && (earliest === null || e.monthKey < earliest)) earliest = e.monthKey;
  }
  for (const src of state.incomeSources) {
    if (src.isRecurring || !src.monthKey || src.monthKey === 'recurring') continue;
    if (earliest === null || src.monthKey < earliest) earliest = src.monthKey;
  }
  if (earliest === null || earliest >= selectedMonthKey) return 0;

  const oldestAllowed = shiftMonthKey(selectedMonthKey, -MAX_CARRY_OVER_MONTHS);
  let cursor = earliest < oldestAllowed ? oldestAllowed : earliest;
  const lastMonth =
    selectedMonthKey <= currentMonthKey ? shiftMonthKey(selectedMonthKey, -1) : currentMonthKey;

  const commitments = state.commitments.reduce((acc, c) => acc + c.amount, 0);
  const savings = state.savingsGoal || 0;

  let carry = 0;
  while (cursor <= lastMonth) {
    const income = computeMonthIncomeTotal(state, cursor);
    const spent = state.expenses.reduce(
      (acc, e) => acc + (e.monthKey === cursor ? e.amount : 0),
      0,
    );
    carry = Math.max(0, roundMoney(carry + income - commitments - savings - spent));
    cursor = shiftMonthKey(cursor, 1);
  }
  return carry;
}

export function computeMetrics(
  state: AppState,
  selectedMonthKey: string = getMalaysiaDateParts().monthKey,
  now: Date = new Date(),
): MonthlyBudgetMetrics {
  const today = getMalaysiaDateParts(now);
  const { year, month } = parseMonthKey(selectedMonthKey);
  const daysInMonth = getDaysInMonth(year, month);

  const isCurrentMonth = selectedMonthKey === today.monthKey;
  const isPastMonth = selectedMonthKey < today.monthKey;

  const daysLeft = isCurrentMonth
    ? Math.max(1, daysInMonth - today.day + 1)
    : isPastMonth
      ? 0
      : daysInMonth;

  const elapsedDays = isCurrentMonth ? Math.max(1, today.day) : isPastMonth ? daysInMonth : 0;
  const monthProgressPct = Math.max(
    0,
    Math.min(100, Math.round((elapsedDays / daysInMonth) * 100)),
  );

  const monthExpenses = state.expenses.filter((e) => e.monthKey === selectedMonthKey);
  const totalSpent = monthExpenses.reduce((acc, e) => acc + e.amount, 0);
  const nonOneOffSpent = monthExpenses.reduce((acc, e) => acc + (e.isOneOff ? 0 : e.amount), 0);
  const spentToday = isCurrentMonth
    ? monthExpenses.reduce(
        (acc, e) => acc + (e.dateKey === today.dateKey && !e.isOneOff ? e.amount : 0),
        0,
      )
    : 0;

  const totalCommitments = state.commitments.reduce((acc, c) => acc + c.amount, 0);

  const recurringIncomeSources = state.incomeSources.filter(
    (s) => s.isRecurring || s.monthKey === 'recurring' || !s.monthKey,
  );
  const oneOffIncomeThisMonth = state.incomeSources
    .filter((s) => !s.isRecurring && s.monthKey === selectedMonthKey)
    .reduce((acc, s) => acc + s.monthlyAmount, 0);
  const recurringIncomeSum = recurringIncomeSources.reduce((acc, s) => acc + s.monthlyAmount, 0);

  const baseAllowance = recurringIncomeSum > 0 ? 0 : state.user.monthlyAllowance || 0;
  const monthIncomeEntries = recurringIncomeSum + oneOffIncomeThisMonth;

  // Optional carry-over: unspent balance rolls forward month after month (cumulative).
  const carryOverAmount = computeCarryOver(state, selectedMonthKey, today.monthKey);

  const totalIncome = baseAllowance + monthIncomeEntries + carryOverAmount;
  const monthlySavingsAllocated = state.savingsGoal || 0;
  const netFreeToSpend = Math.max(0, totalIncome - totalCommitments - monthlySavingsAllocated);
  const remaining = totalIncome - totalCommitments - monthlySavingsAllocated - totalSpent;

  const effectiveDaysLeft = Math.max(1, daysLeft || daysInMonth);
  const remainingForDaily = Math.max(
    0,
    totalIncome - totalCommitments - monthlySavingsAllocated - nonOneOffSpent,
  );
  const dailySafeToSpend =
    totalIncome > 0
      ? isCurrentMonth
        ? (remainingForDaily + spentToday) / effectiveDaysLeft
        : netFreeToSpend / daysInMonth
      : 0;
  const leftToday = isCurrentMonth ? dailySafeToSpend - spentToday : dailySafeToSpend;

  const categoryTotals: Record<string, number> = {};
  for (const cat of state.categories) {
    categoryTotals[cat.name] = 0;
  }
  for (const exp of monthExpenses) {
    const normalized = normalizeCategoryName(exp.category);
    categoryTotals[normalized] = (categoryTotals[normalized] ?? 0) + exp.amount;
  }

  const monthSettlements = state.settlements.filter(
    (s) => !s.monthKey || s.monthKey === selectedMonthKey,
  );
  const totalOwed = monthSettlements
    .filter((s) => s.status !== 'settled')
    .reduce((acc, s) => acc + s.amount, 0);

  const activeSettlementsCount = monthSettlements.filter((s) => s.status !== 'settled').length;

  return {
    selectedMonthKey,
    isCurrentMonth,
    isPastMonth,
    daysInMonth,
    daysLeft,
    monthProgressPct,
    baseAllowance,
    monthIncomeEntries,
    carryOverAmount,
    totalIncome,
    totalCommitments,
    monthlySavingsAllocated,
    totalSpent,
    spentToday,
    remaining,
    netFreeToSpend,
    dailySafeToSpend,
    leftToday,
    categoryTotals,
    totalOwed,
    activeSettlementsCount,
    monthExpenses,
  };
}

// ---------------- In-App Alerts / Reminders ----------------

export function computeAppAlerts(
  state: AppState,
  metrics: MonthlyBudgetMetrics,
  lang: Language,
  now: Date = new Date(),
): AppAlert[] {
  const alerts: AppAlert[] = [];
  const prefs = state.user.reminderPrefs ?? DEFAULT_REMINDER_PREFS;
  const today = getMalaysiaDateParts(now);
  const tomorrowKey = addDaysToDateKey(today.dateKey, 1);

  if (prefs.budget80 && metrics.netFreeToSpend > 0) {
    const pct = (metrics.totalSpent / metrics.netFreeToSpend) * 100;
    if (pct >= 80) {
      alerts.push({
        id: 'alert-budget-80',
        tone: pct >= 100 ? 'danger' : 'warning',
        title:
          lang === 'bm'
            ? `${Math.min(999, Math.round(pct))}% bajet bulanan telah digunakan`
            : `${Math.min(999, Math.round(pct))}% of monthly budget used`,
        message:
          lang === 'bm'
            ? `Anda telah membelanjakan ${formatRM(metrics.totalSpent)} daripada ${formatRM(metrics.netFreeToSpend)}.`
            : `You have spent ${formatRM(metrics.totalSpent)} out of ${formatRM(metrics.netFreeToSpend)}.`,
        actionTab: 'insights',
      });
    }
  }

  if (
    prefs.overDailyLimit &&
    metrics.isCurrentMonth &&
    metrics.totalIncome > 0 &&
    metrics.leftToday < 0
  ) {
    alerts.push({
      id: 'alert-over-daily',
      tone: 'danger',
      title: lang === 'bm' ? 'Melebihi had harian hari ini' : 'Over today’s daily limit',
      message:
        lang === 'bm'
          ? `Perbelanjaan hari ini melebihi had sebanyak ${formatRM(Math.abs(metrics.leftToday))}.`
          : `Today's spending is over your daily safe limit by ${formatRM(Math.abs(metrics.leftToday))}.`,
      actionTab: 'expenses',
    });
  }

  if (prefs.monthEnd3Days && metrics.isCurrentMonth && metrics.daysLeft <= 3) {
    alerts.push({
      id: 'alert-month-end',
      tone: 'info',
      title:
        lang === 'bm'
          ? `Hujung bulan dalam ${metrics.daysLeft} hari`
          : `Month ends in ${metrics.daysLeft} day${metrics.daysLeft === 1 ? '' : 's'}`,
      message:
        lang === 'bm'
          ? `Baki bulan ini: ${formatRM(metrics.remaining)}. Semak semula sasaran simpanan anda!`
          : `Remaining this month: ${formatRM(metrics.remaining)}. Great time to top up your savings goal!`,
      actionTab: 'profile',
    });
  }

  if (prefs.unpaidSplitBill) {
    const unpaid = state.settlements.filter((s) => s.status !== 'settled');
    if (unpaid.length > 0) {
      const sum = unpaid.reduce((acc, s) => acc + s.amount, 0);
      alerts.push({
        id: 'alert-unpaid-split',
        tone: 'warning',
        title:
          lang === 'bm'
            ? `${unpaid.length} bil kongsi belum selesai`
            : `${unpaid.length} unpaid split-bill settlement${unpaid.length > 1 ? 's' : ''}`,
        message:
          lang === 'bm'
            ? `Jumlah belum selesai ialah ${formatRM(sum)} dalam kumpulan anda.`
            : `Total unsettled split amount is ${formatRM(sum)} across your groups.`,
        actionTab: 'groups',
      });
    }
  }

  if (prefs.recurringTomorrow) {
    const dueTomorrow = state.recurringItems.filter(
      (r) => r.active && r.nextDueDateKey === tomorrowKey,
    );
    if (dueTomorrow.length > 0) {
      const names = dueTomorrow.map((r) => `${r.title} (${formatRM(r.amount)})`).join(', ');
      alerts.push({
        id: 'alert-recurring-tomorrow',
        tone: 'info',
        title:
          lang === 'bm' ? 'Bil berulang dijadualkan esok' : 'Recurring transaction due tomorrow',
        message: names,
        actionTab: 'profile',
      });
    }
  }

  return alerts;
}

// ---------------- CSV Export ----------------

function escapeCsvCell(val: string | number | boolean, isText = false): string {
  let s = String(val ?? '');
  // Stop spreadsheet apps from running user text as a formula (CSV injection).
  if (isText && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportExpensesToCsv(
  expenses: Expense[],
  filename = 'siswabajet-expenses.csv',
): void {
  const header = [
    'Date',
    'Description',
    'Category',
    'Payment Method',
    'Amount (RM)',
    'One-Off',
    'Group',
  ];
  const rows = expenses.map((e) => [
    e.dateKey,
    e.description,
    e.category,
    e.paymentMethod,
    e.amount.toFixed(2),
    e.isOneOff ? 'Yes' : 'No',
    e.groupTag || '',
  ]);
  const textColumns = new Set([1, 2, 3, 6]);
  const csv = [header, ...rows]
    .map((row) => row.map((cell, i) => escapeCsvCell(cell, textColumns.has(i))).join(','))
    .join('\r\n');
  // BOM so Excel opens UTF-8 (Bahasa Malaysia characters) correctly.
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
````

### FILE: src/types.ts

````ts
export type Language = 'en' | 'bm';

export type ThemeMode = 'light' | 'dark';

export type NavTab = 'dashboard' | 'expenses' | 'groups' | 'insights' | 'profile';

export type ExpenseCategory = string;

export type PaymentMethod =
  | 'Cash'
  | 'DuitNow'
  | 'TNG eWallet'
  | 'Card'
  | 'Bank'
  | 'DuitNow QR'
  | 'Debit Card';

export type IncomeSourceType =
  | 'allowance'
  | 'ptptn'
  | 'jpa'
  | 'mara'
  | 'part_time'
  | 'other';

export interface ReminderPreferences {
  budget80: boolean;
  overDailyLimit: boolean;
  monthEnd3Days: boolean;
  unpaidSplitBill: boolean;
  recurringTomorrow: boolean;
}

export interface CategoryBudget {
  id: string;
  name: string;
  nameBm?: string;
  icon: string;
  color: string;
  monthlyBudget: number;
  isDefault: boolean;
  order: number;
}

export interface UserProfile {
  name: string;
  firstName: string;
  email: string;
  campus: string;
  paydayDay: number;
  monthlyAllowance: number;
  carryOverEnabled: boolean;
  onboardingCompleted: boolean;
  theme: ThemeMode;
  reminderPrefs: ReminderPreferences;
  isGuest?: boolean;
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  dateLabel: string;
  dateMs: number;
  dateKey: string; // YYYY-MM-DD in Asia/Kuala_Lumpur
  monthKey: string; // YYYY-MM in Asia/Kuala_Lumpur
  isToday: boolean;
  isOneOff: boolean;
  groupTag?: string;
  recurringId?: string;
  createdAt: number;
}

export interface IncomeSource {
  id: string;
  name: string;
  monthlyAmount: number;
  sourceType: IncomeSourceType;
  icon: string;
  isRecurring: boolean;
  isSemesterSmoothed?: boolean;
  semesterTotal?: number;
  semesterMonths?: number;
  dateMs: number;
  dateKey: string;
  monthKey: string; // YYYY-MM or 'recurring'
}

export interface FixedCommitment {
  id: string;
  name: string;
  amount: number;
  icon: string;
  iconColorClass: string;
}

export interface RecurringTransaction {
  id: string;
  kind: 'expense' | 'income';
  title: string;
  amount: number;
  category: string;
  paymentMethod: PaymentMethod;
  frequency: 'weekly' | 'monthly';
  dayOfMonth: number; // 1..31
  dayOfWeek: number; // 0..6 (Sun..Sat)
  nextDueDateKey: string; // YYYY-MM-DD
  lastGeneratedDateKey: string;
  active: boolean;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDateKey: string; // YYYY-MM-DD or ''
  icon: string;
}

export interface Housemate {
  id: string;
  name: string;
  initials: string;
  phone: string;
  avatarClass: string;
}

export interface GroupBill {
  id: string;
  groupId: string;
  title: string;
  subtotal: number;
  serviceCharge: number;
  sst: number;
  total: number;
  payerMemberId: string;
  payerName: string;
  splitMethod: string;
  dateMs: number;
  dateKey: string;
  monthKey: string;
}

export interface GroupSettlement {
  id: string;
  groupId: string;
  billId?: string;
  fromMemberId: string;
  fromName: string;
  fromInitials: string;
  toMemberId: string;
  toName: string;
  toInitials: string;
  description: string;
  amount: number;
  duitNowPhone: string;
  status: 'action_needed' | 'pending_confirmation' | 'settled';
  paidVia?: string;
  updatedLabel?: string;
  dateMs?: number;
  dateKey?: string;
  monthKey?: string;
}

export interface SplitGroup {
  id: string;
  name: string;
  location: string;
  monthlyPool: number;
  members: Housemate[];
}

export interface AiInsightTip {
  icon: string;
  badge: string;
  badgeTone: 'success' | 'warning' | 'primary';
  title: string;
  description: string;
}

export interface AppAlert {
  id: string;
  tone: 'warning' | 'danger' | 'info';
  title: string;
  message: string;
  actionTab?: NavTab;
}

export interface AppState {
  isAuthenticated: boolean;
  profileLoaded: boolean;
  lang: Language;
  user: UserProfile;
  categories: CategoryBudget[];
  expenses: Expense[];
  incomeSources: IncomeSource[];
  commitments: FixedCommitment[];
  recurringItems: RecurringTransaction[];
  savingsGoals: SavingsGoal[];
  savingsGoal: number;
  savedThisMonth: number;
  groups: SplitGroup[];
  activeGroupId: string;
  groupBills: GroupBill[];
  settlements: GroupSettlement[];
  aiTips: AiInsightTip[];
  monthlyTrendHistory: Array<{ month: string; amount: number }>;
}
````

### FILE: src/components/AiAssistantModal.tsx

````tsx
import { aiPost } from '../aiClient';
import React, { useState } from 'react';
import { t } from '../i18n';
import type { Language } from '../types';

interface AiAssistantModalProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
  financialContext: Record<string, unknown>;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  lang,
  isOpen,
  onClose,
  financialContext,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text:
        lang === 'en'
          ? 'Hi! I am SiswaBajet AI. Ask me about your daily safe-to-spend, campus meal savings, or settling up with housemates.'
          : 'Hai! Saya SiswaBajet AI. Tanya saya tentang bajet selamat dibelanja harian, tip jimat makan kampus, atau bil rakan serumah.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const starterPrompts =
    lang === 'en'
      ? [
          'Can I afford a RM 25 dinner tonight?',
          'How do I hit my RM 100 tabung goal faster?',
          'Summarize my housemate debts',
        ]
      : [
          'Mampu tak saya makan malam RM 25 malam ini?',
          'Macam mana nak capai tabung RM 100 lebih cepat?',
          'Ringkaskan hutang rumah sewa saya',
        ];

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const data = await aiPost<{ reply?: string }>('chat', {
        message: trimmed,
        history: nextMessages,
        lang,
        context: financialContext,
      });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.reply || 'Unable to generate a response right now.' },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to contact AI assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="w-full max-w-xl glass-card bg-surface-container-lowest/95 rounded-2xl shadow-2xl border border-surface-container-lowest/70 flex flex-col max-h-[85vh] overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-outline-variant/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center">
              <span className="material-symbols-outlined">smart_toy</span>
            </div>
            <div>
              <h2 className="text-base font-bold text-on-surface">{t(lang, 'ask_ai_assistant')}</h2>
              <p className="text-xs text-on-surface-variant">
                {lang === 'en'
                  ? 'Grounded in your live SiswaBajet numbers'
                  : 'Berdasarkan angka bajet semasa anda'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={lang === 'en' ? 'Close' : 'Tutup'}
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-primary text-on-primary rounded-br-sm'
                    : 'bg-surface-container-low text-on-surface rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-surface-container-low text-on-surface-variant rounded-2xl px-4 py-3 text-xs font-medium flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] animate-spin">
                  progress_activity
                </span>
                <span>{lang === 'en' ? 'Thinking...' : 'Sedang berfikir...'}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs font-medium">
              {error}
            </div>
          )}
        </div>

        {/* Starter chips */}
        <div className="px-6 pb-2 flex flex-wrap gap-1.5">
          {starterPrompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendMessage(p)}
              className="px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-surface-container text-xs font-medium text-primary transition-colors"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-outline-variant/30 flex items-center gap-2"
        >
          <input
            aria-label={lang === 'en' ? 'Your question' : 'Soalan anda'}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={lang === 'en' ? 'Ask about your budget...' : 'Tanya tentang bajet anda...'}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-surface-container-low/70 border border-outline-variant/60 text-sm focus:outline-none focus:border-primary"
          />
          <button
            type="submit"
            aria-label={lang === 'en' ? 'Send message' : 'Hantar mesej'}
            disabled={loading || !input.trim()}
            className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container disabled:opacity-50 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
          </button>
        </form>
      </section>
    </div>
  );
};
````

### FILE: src/components/AppShell.tsx

````tsx
import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Home,
  Lightbulb,
  Moon,
  PieChart,
  Plus,
  Receipt,
  RotateCcw,
  Settings,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import { t } from '../i18n';
import {
  formatMalaysiaHeaderDate,
  formatMonthYearLabel,
  formatRM,
  getShortMonthFromKey,
} from '../store';
import type {
  AppAlert,
  Language,
  NavTab,
  SplitGroup,
  ThemeMode,
  UserProfile,
} from '../types';
import { OfflineIndicator, PWAInstallButton } from './PwaHelpers';

interface AppShellProps {
  lang: Language;
  theme: ThemeMode;
  now: Date;
  todayMonthKey: string;
  selectedMonthKey: string;
  onShiftMonth: (delta: number) => void;
  onBackToCurrentMonth: () => void;
  activeTab: NavTab;
  breadcrumbCurrent: string;
  breadcrumbParent?: string;
  onBreadcrumbParentClick?: () => void;
  onSelectTab: (tab: NavTab) => void;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onOpenQuickAdd: () => void;
  user: UserProfile;
  activeGroup?: SplitGroup;
  remainingBalance: number;
  daysLeft: number;
  alerts: AppAlert[];
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  Icon: React.FC<{ size?: number }>;
  key: 'nav_dashboard' | 'nav_expenses' | 'nav_groups' | 'nav_insights' | 'nav_profile';
}> = [
  { id: 'dashboard', Icon: Home, key: 'nav_dashboard' },
  { id: 'expenses', Icon: Receipt, key: 'nav_expenses' },
  { id: 'groups', Icon: Users, key: 'nav_groups' },
  { id: 'insights', Icon: PieChart, key: 'nav_insights' },
  { id: 'profile', Icon: Settings, key: 'nav_profile' },
];

export const AppShell: React.FC<AppShellProps> = ({
  lang,
  theme,
  now,
  todayMonthKey,
  selectedMonthKey,
  onShiftMonth,
  onBackToCurrentMonth,
  activeTab,
  breadcrumbCurrent,
  breadcrumbParent,
  onBreadcrumbParentClick,
  onSelectTab,
  onToggleLang,
  onToggleTheme,
  onOpenQuickAdd,
  user,
  activeGroup,
  remainingBalance,
  daysLeft,
  alerts,
  children,
}) => {
  const [alertsOpen, setAlertsOpen] = useState(false);

  const userInitials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const liveDateLabel = formatMalaysiaHeaderDate(lang, now);
  const selectedMonthLabel = formatMonthYearLabel(selectedMonthKey, lang);
  const isNotCurrentMonth = selectedMonthKey !== todayMonthKey;

  return (
    <div className="min-h-screen ambient-canvas text-on-surface selection:bg-primary-fixed selection:text-on-primary-fixed flex">
      {/* Persistent Desktop Left Sidebar (240px) */}
      <aside className="hidden md:flex fixed top-0 left-0 bottom-0 w-[240px] z-40 glass-sidebar flex-col justify-between p-4">
        <div>
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="w-full flex items-center gap-2.5 px-2 py-2 mb-6 rounded-xl hover:bg-surface-container/60 transition-all text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-on-primary shadow-sm shrink-0">
              <Wallet size={20} />
            </div>
            <span className="text-[22px] leading-7 font-extrabold tracking-tight text-primary whitespace-nowrap">
              {t(lang, 'brand')}
            </span>
          </button>

          <nav aria-label="Main Navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              const NavIcon = item.Icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-3 px-4 min-h-[44px] rounded-xl text-sm font-semibold transition-all active:scale-[0.98] whitespace-nowrap ${
                    isActive
                      ? 'bg-primary-container text-on-primary-container shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container/60'
                  }`}
                >
                  <NavIcon size={18} />
                  <span>{t(lang, item.key)}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Contextual Sidebar Card */}
        {activeTab === 'groups' && activeGroup ? (
          <div className="glass-card rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-on-primary-fixed bg-primary-fixed px-2.5 py-0.5 rounded-full">
                {t(lang, 'active_group')}
              </span>
              <Users size={16} className="text-on-surface-variant" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-on-surface truncate">{activeGroup.name}</h3>
              <p className="text-xs text-on-surface-variant mt-0.5 truncate">{activeGroup.location}</p>
            </div>
            <div className="pt-2 border-t border-outline-variant/40 flex items-center justify-between">
              <span className="text-xs text-on-surface-variant">{t(lang, 'monthly_pool')}</span>
              <span className="text-sm font-semibold text-on-surface tabular-nums">
                {formatRM(activeGroup.monthlyPool)}
              </span>
            </div>
          </div>
        ) : activeTab === 'insights' ? (
          <div className="glass-card rounded-2xl p-4 flex flex-col gap-1">
            <span className="text-[11px] font-medium text-on-surface-variant">
              {t(lang, 'remaining')}
            </span>
            <p className="text-[18px] font-semibold text-on-surface tabular-nums">
              {formatRM(remainingBalance)}
            </p>
            <p className="text-xs text-on-surface-variant tabular-nums">
              {daysLeft}{' '}
              {lang === 'en'
                ? `days left in ${getShortMonthFromKey(selectedMonthKey, lang)}`
                : `hari lagi dalam ${getShortMonthFromKey(selectedMonthKey, lang)}`}
            </p>
          </div>
        ) : activeTab === 'profile' ? (
          <div className="glass-card rounded-2xl p-2.5 flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center text-sm font-semibold shrink-0">
              {userInitials || 'SB'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-on-surface truncate">{user.name}</p>
              <p className="text-xs text-on-surface-variant truncate">{user.campus}</p>
            </div>
          </div>
        ) : (
          <div className="glass-card rounded-xl p-4 bg-primary-fixed/25">
            <div className="flex items-center gap-1.5 text-primary mb-1.5">
              <Lightbulb size={16} />
              <span className="text-xs font-semibold">{t(lang, 'semester_tip')}</span>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {lang === 'en' ? (
                <>
                  Cooking dinner with housemates twice a week saves up to{' '}
                  <span className="font-semibold text-primary tabular-nums">RM 45</span> a month!
                </>
              ) : (
                <>
                  Memasak makan malam bersama rakan serumah dua kali seminggu jimat sehingga{' '}
                  <span className="font-semibold text-primary tabular-nums">RM 45</span> sebulan!
                </>
              )}
            </p>
          </div>
        )}
      </aside>

      {/* Main Shell */}
      <div className="flex-1 md:pl-[240px] min-h-screen flex flex-col min-w-0 pb-28 md:pb-12">
        {/* TopAppBar with Live Malaysia Date + Month/Year Selector */}
        <header className="sticky top-0 z-30 flex flex-wrap justify-between items-center w-full px-4 md:px-6 py-2.5 bg-surface/85 backdrop-blur-md shadow-sm gap-3 border-b border-outline-variant/25">
          {/* Left: Breadcrumb + Live Malaysia Date */}
          <div className="flex flex-col min-w-0">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm font-semibold min-w-0">
              {breadcrumbParent ? (
                <button
                  type="button"
                  onClick={onBreadcrumbParentClick}
                  className="text-on-surface-variant hover:text-primary transition-colors whitespace-nowrap shrink-0"
                >
                  {breadcrumbParent}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectTab('dashboard')}
                  className="font-extrabold text-primary tracking-tight whitespace-nowrap shrink-0"
                >
                  {t(lang, 'brand')}
                </button>
              )}
              <ChevronRight size={15} className="text-on-surface-variant shrink-0" />
              <span className="text-on-surface truncate">{breadcrumbCurrent}</span>
            </nav>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-on-surface-variant mt-0.5">
              <Calendar size={12} className="text-primary shrink-0" />
              <span className="truncate">{liveDateLabel}</span>
            </div>
          </div>

          {/* Center / Right Controls: Month Selector + Offline + Alerts + Theme + Lang + Install */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <OfflineIndicator lang={lang} />

            {/* Month / Year Switcher */}
            <div className="inline-flex items-center rounded-full glass-card px-1.5 py-1 gap-1">
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Bulan sebelumnya' : 'Previous month'}
                onClick={() => onShiftMonth(-1)}
                className="w-7 h-7 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs font-bold text-on-surface px-1.5 whitespace-nowrap">
                {selectedMonthLabel}
              </span>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Bulan berikutnya' : 'Next month'}
                onClick={() => onShiftMonth(1)}
                className="w-7 h-7 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant"
              >
                <ChevronRight size={16} />
              </button>
              {isNotCurrentMonth && (
                <button
                  type="button"
                  onClick={onBackToCurrentMonth}
                  title={t(lang, 'back_to_this_month')}
                  className="ml-0.5 px-2.5 py-1 rounded-full bg-primary text-on-primary text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-primary-container whitespace-nowrap"
                >
                  <RotateCcw size={11} />
                  <span className="hidden sm:inline">{t(lang, 'back_to_this_month')}</span>
                </button>
              )}
            </div>

            {/* Alerts Bell */}
            <div className="relative">
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Peringatan' : 'Reminders'}
                onClick={() => setAlertsOpen((v) => !v)}
                className="w-9 h-9 rounded-full glass-card flex items-center justify-center text-on-surface hover:bg-surface-container/60 relative"
              >
                <Bell size={16} />
                {alerts.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center">
                    {alerts.length}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] glass-card bg-surface-container-lowest/95 rounded-2xl p-4 shadow-2xl border border-outline-variant/40 z-50 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-on-surface uppercase tracking-wider">
                      {lang === 'bm' ? 'Peringatan Bajet' : 'Budget Alerts'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAlertsOpen(false)}
                      className="text-xs text-primary font-semibold"
                    >
                      {lang === 'bm' ? 'Tutup' : 'Close'}
                    </button>
                  </div>
                  {alerts.length === 0 ? (
                    <p className="text-xs text-on-surface-variant py-2">
                      {lang === 'bm'
                        ? 'Semua terkawal! Tiada amaran buat masa ini.'
                        : 'All clear! No alerts right now.'}
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {alerts.map((al) => (
                        <button
                          key={al.id}
                          type="button"
                          onClick={() => {
                            if (al.actionTab) onSelectTab(al.actionTab);
                            setAlertsOpen(false);
                          }}
                          className={`w-full text-left p-3 rounded-xl border text-xs transition-colors ${
                            al.tone === 'danger'
                              ? 'bg-error-container/50 border-danger/30 text-on-surface'
                              : al.tone === 'warning'
                                ? 'bg-secondary-fixed/50 border-warning/30 text-on-surface'
                                : 'bg-surface-container-low border-outline-variant/40 text-on-surface'
                          }`}
                        >
                          <p className="font-bold">{al.title}</p>
                          <p className="text-on-surface-variant mt-0.5 leading-snug">{al.message}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={onToggleTheme}
              className="w-9 h-9 rounded-full glass-card flex items-center justify-center text-on-surface hover:bg-surface-container/60"
            >
              {theme === 'dark' ? <Sun size={16} className="text-warning" /> : <Moon size={16} />}
            </button>

            <PWAInstallButton lang={lang} compact />

            {/* Language BM / EN Toggle */}
            <button
              type="button"
              aria-label="Switch language"
              onClick={onToggleLang}
              className="min-h-[38px] px-3 rounded-full glass-card flex items-center gap-1 text-xs font-semibold text-on-surface hover:bg-surface-container/60 whitespace-nowrap"
            >
              <span className={lang === 'bm' ? 'text-primary font-bold' : 'text-on-surface-variant'}>
                BM
              </span>
              <span className="text-outline-variant">|</span>
              <span className={lang === 'en' ? 'text-primary font-bold' : 'text-on-surface-variant'}>
                EN
              </span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 pt-6 flex flex-col gap-6">
          {children}
        </main>
      </div>

      {/* Global Floating "+" Quick-Add FAB */}
      <button
        type="button"
        aria-label={t(lang, 'quick_add')}
        title={t(lang, 'quick_add')}
        onClick={onOpenQuickAdd}
        className="fixed bottom-20 right-4 md:bottom-7 md:right-7 z-40 h-14 px-5 rounded-full bg-primary hover:bg-primary-container text-on-primary shadow-xl flex items-center gap-2 font-bold text-sm active:scale-95 transition-all"
      >
        <Plus size={22} />
        <span className="hidden sm:inline">{t(lang, 'quick_add')}</span>
      </button>

      {/* Mobile BottomNavBar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-2 py-1.5 bg-surface/92 backdrop-blur-lg rounded-t-xl shadow-lg border-t border-outline-variant/30"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const NavIcon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center px-2.5 py-1.5 rounded-xl active:scale-95 transition-all min-w-[56px] ${
                isActive
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container/60'
              }`}
            >
              <NavIcon size={19} />
              <span className="text-[11px] font-medium whitespace-nowrap mt-0.5">
                {t(lang, item.key)}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
````

### FILE: src/components/AuthView.tsx

````tsx
import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, setPendingSignupName } from '../firebase';
import { t } from '../i18n';
import type { Language } from '../types';
import { PWAInstallButton } from './PwaHelpers';

interface AuthViewProps {
  lang: Language;
  onToggleLang: () => void;
}

function mapAuthError(err: unknown, lang: Language): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const message = err instanceof Error ? err.message : String(err);

  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return lang === 'en'
      ? 'Incorrect email or password. Please check your credentials and try again.'
      : 'Emel atau kata laluan tidak tepat. Sila semak semula dan cuba lagi.';
  }
  if (code === 'auth/email-already-in-use') {
    return lang === 'en'
      ? 'This email is already registered. Switch to Sign In to log into your account.'
      : 'Emel ini telah didaftarkan. Tukar ke Log Masuk untuk masuk ke akaun anda.';
  }
  if (code === 'auth/weak-password') {
    return lang === 'en'
      ? 'Password is too weak. Please use at least 6 characters.'
      : 'Kata laluan terlalu lemah. Sila gunakan sekurang-kurangnya 6 aksara.';
  }
  if (code === 'auth/invalid-email') {
    return lang === 'en'
      ? 'Please enter a valid email address.'
      : 'Sila masukkan alamat emel yang sah.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return lang === 'en'
      ? 'Google sign-in popup was closed before completing.'
      : 'Tetingkap log masuk Google ditutup sebelum selesai.';
  }
  if (code === 'auth/unauthorized-domain') {
    return lang === 'en'
      ? 'This domain is not authorized yet in Firebase Console (Authentication > Settings > Authorized domains).'
      : 'Domain ini belum dibenarkan di Firebase Console (Authentication > Settings > Authorized domains).';
  }
  if (code === 'auth/too-many-requests') {
    return lang === 'en'
      ? 'Too many attempts. Please wait a moment and try again.'
      : 'Terlalu banyak percubaan. Sila tunggu sebentar dan cuba lagi.';
  }
  if (code === 'auth/operation-not-allowed') {
    return lang === 'en'
      ? 'This sign-in method is not enabled yet in Firebase Console (Authentication > Sign-in method).'
      : 'Kaedah log masuk ini belum diaktifkan di Firebase Console (Authentication > Sign-in method).';
  }
  return message;
}

export const AuthView: React.FC<AuthViewProps> = ({ lang, onToggleLang }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  const handleGoogleSignIn = async () => {
    setFeedback(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: mapAuthError(err, lang),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setFeedback({
        tone: 'error',
        text: lang === 'en' ? 'Please enter your email.' : 'Sila masukkan emel anda.',
      });
      return;
    }

    if (password.length < 6) {
      setFeedback({
        tone: 'error',
        text:
          lang === 'en'
            ? 'Password must be at least 6 characters.'
            : 'Kata laluan mestilah sekurang-kurangnya 6 aksara.',
      });
      return;
    }

    if (mode === 'signup') {
      const cleanName = fullName.trim();
      if (!cleanName) {
        setFeedback({
          tone: 'error',
          text: lang === 'en' ? 'Please enter your full name.' : 'Sila masukkan nama penuh anda.',
        });
        return;
      }
      if (password !== confirmPassword) {
        setFeedback({
          tone: 'error',
          text:
            lang === 'en'
              ? 'Passwords do not match. Please re-enter carefully.'
              : 'Kata laluan tidak sepadan. Sila masukkan semula.',
        });
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const cleanName = fullName.trim();
        setPendingSignupName(cleanName);
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err) {
      setPendingSignupName(null);
      setFeedback({
        tone: 'error',
        text: mapAuthError(err, lang),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setFeedback(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setFeedback({
        tone: 'error',
        text:
          lang === 'en'
            ? 'Enter your email address above first so we can send a password reset link.'
            : 'Masukkan alamat emel anda di atas dahulu untuk menerima pautan tetapan semula kata laluan.',
      });
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setFeedback({
        tone: 'success',
        text:
          lang === 'en'
            ? `Password reset email sent to ${cleanEmail}. Check your inbox or spam folder.`
            : `Emel tetapan semula kata laluan telah dihantar ke ${cleanEmail}. Semak peti masuk atau folder spam anda.`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: mapAuthError(err, lang),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen ambient-canvas text-on-surface flex flex-col relative overflow-x-hidden">
      {/* TopAppBar */}
      <header className="sticky top-0 z-40 flex justify-between items-center w-full px-6 py-2.5 bg-surface/80 backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined">account_balance_wallet</span>
          </div>
          <span className="text-[22px] leading-7 tracking-[-0.01em] font-bold text-primary whitespace-nowrap shrink-0">
            {t(lang, 'brand')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton lang={lang} />
          <button
            type="button"
            aria-label="Switch language"
            onClick={onToggleLang}
            className="min-h-[40px] px-3.5 rounded-full glass-card flex items-center gap-1.5 text-xs font-semibold text-on-surface hover:bg-surface-container/60 active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px] text-primary">translate</span>
            <span className={lang === 'bm' ? 'text-primary font-bold' : 'text-on-surface-variant'}>
              BM
            </span>
            <span className="text-outline-variant">|</span>
            <span className={lang === 'en' ? 'text-primary font-bold' : 'text-on-surface-variant'}>
              EN
            </span>
          </button>
        </div>
      </header>

      {/* Main Centered Split-Card Layout */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-5xl rounded-2xl glass-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column */}
          <section className="lg:col-span-6 p-8 flex flex-col justify-between bg-surface-container-low/60">
            <div>
              <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-primary-fixed/60 text-on-primary-fixed-variant text-xs font-semibold mb-6">
                <span className="material-symbols-outlined text-[16px]">school</span>
                <span>{t(lang, 'campus_badge')}</span>
              </div>

              <h1 className="text-[34px] lg:text-[38px] leading-[1.18] tracking-[-0.02em] font-bold text-on-surface mb-4 [text-wrap:balance]">
                {t(lang, 'auth_headline')}
              </h1>

              <p className="text-base leading-6 text-on-surface-variant mb-8">
                {t(lang, 'auth_subtitle')}
              </p>

              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/30">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined">savings</span>
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-on-surface">{t(lang, 'feat1_title')}</h2>
                    <p className="text-xs leading-[18px] text-on-surface-variant mt-0.5">{t(lang, 'feat1_desc')}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/30">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-secondary-container/25 text-secondary flex items-center justify-center">
                    <span className="material-symbols-outlined">receipt_long</span>
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-on-surface">{t(lang, 'feat2_title')}</h2>
                    <p className="text-xs leading-[18px] text-on-surface-variant mt-0.5">{t(lang, 'feat2_desc')}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/30">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-primary-container/15 text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined">offline_pin</span>
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-on-surface">{t(lang, 'feat3_title')}</h2>
                    <p className="text-xs leading-[18px] text-on-surface-variant mt-0.5">{t(lang, 'feat3_desc')}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 flex items-center gap-2 text-on-surface-variant text-xs font-semibold">
              <span className="material-symbols-outlined material-symbols-filled text-[18px] text-success">
                verified
              </span>
              <span>{t(lang, 'trusted_note')}</span>
            </div>
          </section>

          {/* Right Column: Google + Email/Password Sign In / Sign Up */}
          <section className="lg:col-span-6 p-8 flex flex-col justify-center bg-surface-container-lowest/90">
            <div
              aria-label="Authentication mode"
              role="tablist"
              className="p-1 rounded-xl bg-surface-container-low border border-outline-variant/40 grid grid-cols-2 gap-1 mb-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => {
                  setMode('signin');
                  setFeedback(null);
                }}
                className={`min-h-[42px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
                  mode === 'signin'
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t(lang, 'tab_signin')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setFeedback(null);
                }}
                className={`min-h-[42px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t(lang, 'tab_signup')}
              </button>
            </div>

            <div className="mb-5">
              <h2 className="text-[22px] leading-7 font-bold text-on-surface">
                {mode === 'signin' ? t(lang, 'signin_heading') : t(lang, 'signup_heading')}
              </h2>
              <p className="text-sm text-on-surface-variant mt-1">
                {mode === 'signin' ? t(lang, 'signin_sub') : t(lang, 'signup_sub')}
              </p>
            </div>

            {/* Continue with Google Button */}
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[46px] mb-4 rounded-xl bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low text-on-surface text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-all active:scale-[0.99] disabled:opacity-60"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>{t(lang, 'continue_google')}</span>
            </button>

            <div className="relative flex items-center py-1 mb-4">
              <div className="flex-grow border-t border-outline-variant/50" />
              <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                {lang === 'bm' ? 'atau dengan emel' : 'or with email'}
              </span>
              <div className="flex-grow border-t border-outline-variant/50" />
            </div>

            {feedback && (
              <div
                className={`mb-4 px-4 py-3 rounded-xl border text-xs font-medium flex items-start gap-2 leading-relaxed ${
                  feedback.tone === 'success'
                    ? 'bg-success/10 border-success/25 text-success'
                    : 'bg-error-container/60 border-danger/20 text-on-error-container'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
                  {feedback.tone === 'success' ? 'check_circle' : 'error'}
                </span>
                <span>{feedback.text}</span>
              </div>
            )}

            <form className="space-y-3.5" onSubmit={handleSubmit}>
              {mode === 'signup' && (
                <div>
                  <label htmlFor="full-name" className="block text-xs font-semibold text-on-surface mb-1">
                    {t(lang, 'full_name')}
                  </label>
                  <input
                    id="full-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={lang === 'en' ? 'e.g. Aiman Hakim' : 'cth. Aiman Hakim'}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-sm focus:border-primary outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="student-email" className="block text-xs font-semibold text-on-surface mb-1">
                  {t(lang, 'student_email')}
                </label>
                <input
                  id="student-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@student.edu.my"
                  className="w-full min-h-[44px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-sm focus:border-primary outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="password" className="block text-xs font-semibold text-on-surface">
                    {t(lang, 'password')}
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleForgotPassword}
                      className="text-xs font-semibold text-primary hover:underline disabled:opacity-60"
                    >
                      {t(lang, 'forgot_password')}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={lang === 'en' ? 'Minimum 6 characters' : 'Minimum 6 aksara'}
                    className="w-full min-h-[44px] pl-4 pr-12 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-sm focus:border-primary outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPassword((p) => !p)}
                    className="w-11 h-11 flex items-center justify-center text-outline hover:text-on-surface absolute right-0 top-1/2 -translate-y-1/2"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label htmlFor="confirm-password" className="block text-xs font-semibold text-on-surface mb-1">
                    {lang === 'en' ? 'Confirm Password' : 'Sahkan Kata Laluan'}
                  </label>
                  <input
                    id="confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={lang === 'en' ? 'Re-enter your password' : 'Masukkan semula kata laluan'}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-sm focus:border-primary outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container active:scale-[0.98] disabled:opacity-60 transition-all shadow-sm flex items-center justify-center gap-2"
              >
                <span>
                  {loading
                    ? lang === 'en'
                      ? 'Please wait...'
                      : 'Sila tunggu...'
                    : mode === 'signin'
                      ? t(lang, 'tab_signin')
                      : t(lang, 'tab_signup')}
                </span>
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
};
````

### FILE: src/components/BudgetPlanView.tsx

````tsx
import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Download,
  Edit3,
  LogOut,
  Moon,
  Plus,
  Repeat,
  Sun,
  Tag,
  Target,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  addDaysToDateKey,
  computeNextMonthlyDateKey,
  dateKeyToMs,
  exportExpensesToCsv,
  formatRM,
  formatShortDate,
  getMalaysiaDateParts,
  PAYMENT_METHODS,
  sanitizeDecimalDraft,
  validateAmountInput,
} from '../store';
import type {
  CategoryBudget,
  Expense,
  FixedCommitment,
  IncomeSource,
  IncomeSourceType,
  Language,
  PaymentMethod,
  RecurringTransaction,
  ReminderPreferences,
  SavingsGoal,
  ThemeMode,
  UserProfile,
} from '../types';
import { CATEGORY_ICON_OPTIONS, CategoryIcon } from './CategoryIcon';
import { PWAInstallButton } from './PwaHelpers';

interface BudgetPlanViewProps {
  lang: Language;
  theme: ThemeMode;
  user: UserProfile;
  categories: CategoryBudget[];
  expenses: Expense[];
  incomeSources: IncomeSource[];
  commitments: FixedCommitment[];
  recurringItems: RecurringTransaction[];
  savingsGoals: SavingsGoal[];
  totalIncome: number;
  totalCommitments: number;
  netFreeToSpend: number;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onToggleCarryOver: (enabled: boolean) => void;
  onUpdateReminderPrefs: (prefs: ReminderPreferences) => void;
  onAddIncome: (source: Omit<IncomeSource, 'id'>) => void;
  onDeleteIncome: (id: string) => void;
  onSaveCategory: (cat: CategoryBudget, isNew: boolean) => void;
  onDeleteCategory: (id: string) => void;
  onUpdateCommitments: (next: FixedCommitment[]) => void;
  onSaveRecurring: (item: RecurringTransaction, isNew: boolean) => void;
  onDeleteRecurring: (id: string) => void;
  onSaveSavingsGoal: (goal: SavingsGoal, isNew: boolean) => void;
  onDeleteSavingsGoal: (id: string) => void;
  onUpdateProfile: (patch: {
    name: string;
    firstName: string;
    campus: string;
    paydayDay: number;
    monthlyAllowance: number;
    carryOverEnabled: boolean;
  }) => void;
  onDeleteAccount: () => Promise<void>;
  onSignOut: () => void;
}

const COLOR_SWATCHES = ['#00685f', '#008378', '#fea619', '#924628', '#2563eb', '#7c3aed', '#e11d48', '#475569'];

export const BudgetPlanView: React.FC<BudgetPlanViewProps> = ({
  lang,
  theme,
  user,
  categories,
  expenses,
  incomeSources,
  commitments,
  recurringItems,
  savingsGoals,
  totalIncome,
  totalCommitments,
  netFreeToSpend,
  onToggleLang,
  onToggleTheme,
  onToggleCarryOver,
  onUpdateReminderPrefs,
  onAddIncome,
  onDeleteIncome,
  onSaveCategory,
  onDeleteCategory,
  onUpdateCommitments,
  onSaveRecurring,
  onDeleteRecurring,
  onSaveSavingsGoal,
  onDeleteSavingsGoal,
  onUpdateProfile,
  onDeleteAccount,
  onSignOut,
}) => {
  const today = getMalaysiaDateParts();

  // Add Income modal (amount starts empty)
  const [addIncomeOpen, setAddIncomeOpen] = useState(false);
  const [incName, setIncName] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incType, setIncType] = useState<IncomeSourceType>('allowance');
  const [incRecurring, setIncRecurring] = useState(true);
  const [incSmoothed, setIncSmoothed] = useState(false);
  const [incSemMonths, setIncSemMonths] = useState('4');
  const [incDateKey, setIncDateKey] = useState(today.dateKey);
  const [incError, setIncError] = useState<string | null>(null);

  // Category modal (add or edit budget)
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryBudget | null>(null);
  const [catName, setCatName] = useState('');
  const [catBudget, setCatBudget] = useState('');
  const [catIcon, setCatIcon] = useState<string>('tag');
  const [catColor, setCatColor] = useState('#00685f');
  const [catError, setCatError] = useState<string | null>(null);

  // Commitments modal
  const [editCommitmentsOpen, setEditCommitmentsOpen] = useState(false);
  const [draftCommitments, setDraftCommitments] = useState<FixedCommitment[]>(commitments);
  const [newComName, setNewComName] = useState('');
  const [newComAmount, setNewComAmount] = useState('');

  // Recurring Transactions modal
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [recKind, setRecKind] = useState<'expense' | 'income'>('expense');
  const [recTitle, setRecTitle] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recCat, setRecCat] = useState(categories[0]?.name || 'Sewa');
  const [recPm, setRecPm] = useState<PaymentMethod>('Bank');
  const [recFreq, setRecFreq] = useState<'weekly' | 'monthly'>('monthly');
  const [recNextDate, setRecNextDate] = useState(today.dateKey);
  const [recError, setRecError] = useState<string | null>(null);

  // Savings Goals modal (create + top-up)
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDate, setGoalDate] = useState('');
  const [goalError, setGoalError] = useState<string | null>(null);

  const [topUpGoal, setTopUpGoal] = useState<SavingsGoal | null>(null);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [topUpError, setTopUpError] = useState<string | null>(null);

  // Profile modal
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [draftName, setDraftName] = useState(user.name);
  const [draftCampus, setDraftCampus] = useState(user.campus);
  const [draftPayday, setDraftPayday] = useState(String(user.paydayDay || 1));
  const [draftAllowance, setDraftAllowance] = useState(
    user.monthlyAllowance > 0 ? user.monthlyAllowance.toFixed(2) : '',
  );
  const [draftCarryOver, setDraftCarryOver] = useState(user.carryOverEnabled);

  // Delete Account confirmation
  const [deleteAcctOpen, setDeleteAcctOpen] = useState(false);
  const [deletingAcct, setDeletingAcct] = useState(false);
  const [deleteAcctError, setDeleteAcctError] = useState<string | null>(null);

  const handleSaveIncome = (e: React.FormEvent) => {
    e.preventDefault();
    setIncError(null);
    if (!incName.trim()) {
      setIncError(lang === 'bm' ? 'Masukkan nama sumber.' : 'Enter a source name.');
      return;
    }
    const check = validateAmountInput(incAmount, lang);
    if (!check.valid) {
      setIncError(check.error || null);
      return;
    }
    const months = Math.max(1, Math.min(12, Number.parseInt(incSemMonths, 10) || 4));
    const monthlyAmount = incSmoothed
      ? Math.round((check.value / months) * 100) / 100
      : check.value;
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(incDateKey) ? incDateKey : today.dateKey;
    onAddIncome({
      name: incName.trim(),
      monthlyAmount,
      sourceType: incType,
      icon: incSmoothed ? 'school' : 'payments',
      isRecurring: incRecurring,
      isSemesterSmoothed: incSmoothed,
      semesterTotal: incSmoothed ? check.value : undefined,
      semesterMonths: incSmoothed ? months : undefined,
      dateMs: dateKeyToMs(cleanDate),
      dateKey: cleanDate,
      monthKey: incRecurring ? 'recurring' : cleanDate.slice(0, 7),
    });
    setIncName('');
    setIncAmount('');
    setIncSmoothed(false);
    setAddIncomeOpen(false);
  };

  const openCategoryModal = (cat?: CategoryBudget) => {
    setCatError(null);
    if (cat) {
      setEditingCat(cat);
      setCatName(cat.name);
      setCatBudget(cat.monthlyBudget > 0 ? cat.monthlyBudget.toFixed(2) : '');
      setCatIcon(cat.icon);
      setCatColor(cat.color);
    } else {
      setEditingCat(null);
      setCatName('');
      setCatBudget('');
      setCatIcon('tag');
      setCatColor('#00685f');
    }
    setCatModalOpen(true);
  };

  const handleSaveCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCatError(null);
    if (!catName.trim()) {
      setCatError(lang === 'bm' ? 'Masukkan nama kategori.' : 'Enter a category name.');
      return;
    }
    let parsedBudget = 0;
    if (catBudget.trim()) {
      const check = validateAmountInput(catBudget, lang, { allowZero: true });
      if (!check.valid) {
        setCatError(check.error || null);
        return;
      }
      parsedBudget = check.value;
    }
    const isNew = !editingCat;
    const cat: CategoryBudget = editingCat
      ? {
          ...editingCat,
          name: editingCat.isDefault ? editingCat.name : catName.trim(),
          nameBm: editingCat.isDefault ? editingCat.nameBm : catName.trim(),
          icon: catIcon,
          color: catColor,
          monthlyBudget: parsedBudget,
        }
      : {
          id: `cat-${Date.now()}`,
          name: catName.trim(),
          nameBm: catName.trim(),
          icon: catIcon,
          color: catColor,
          monthlyBudget: parsedBudget,
          isDefault: false,
          order: categories.length,
        };
    onSaveCategory(cat, isNew);
    setCatModalOpen(false);
  };

  const handleSaveRecurringSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRecError(null);
    if (!recTitle.trim()) {
      setRecError(lang === 'bm' ? 'Masukkan tajuk transaksi berulang.' : 'Enter a title.');
      return;
    }
    const check = validateAmountInput(recAmount, lang);
    if (!check.valid) {
      setRecError(check.error || null);
      return;
    }
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(recNextDate) ? recNextDate : today.dateKey;
    const dayOfMonth = Number(cleanDate.slice(8, 10)) || 1;
    const dt = new Date(dateKeyToMs(cleanDate));
    const dayOfWeek = dt.getUTCDay();
    onSaveRecurring(
      {
        id: `rec-${Date.now()}`,
        kind: recKind,
        title: recTitle.trim(),
        amount: check.value,
        category: recKind === 'income' ? 'Income' : recCat,
        paymentMethod: recPm,
        frequency: recFreq,
        dayOfMonth,
        dayOfWeek,
        nextDueDateKey: cleanDate,
        lastGeneratedDateKey: '',
        active: true,
      },
      true,
    );
    setRecTitle('');
    setRecAmount('');
    setRecModalOpen(false);
  };

  const handleSaveGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGoalError(null);
    if (!goalTitle.trim()) {
      setGoalError(lang === 'bm' ? 'Masukkan nama sasaran.' : 'Enter a goal title.');
      return;
    }
    const check = validateAmountInput(goalTarget, lang, { max: 1000000 });
    if (!check.valid) {
      setGoalError(check.error || null);
      return;
    }
    onSaveSavingsGoal(
      {
        id: `goal-${Date.now()}`,
        title: goalTitle.trim(),
        targetAmount: check.value,
        currentAmount: 0,
        targetDateKey: goalDate,
        icon: 'target',
      },
      true,
    );
    setGoalTitle('');
    setGoalTarget('');
    setGoalDate('');
    setGoalModalOpen(false);
  };

  const handleTopUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topUpGoal) return;
    setTopUpError(null);
    const check = validateAmountInput(topUpAmount, lang, { max: 1000000 });
    if (!check.valid) {
      setTopUpError(check.error || null);
      return;
    }
    onSaveSavingsGoal(
      {
        ...topUpGoal,
        currentAmount: Math.round((topUpGoal.currentAmount + check.value) * 100) / 100,
      },
      false,
    );
    setTopUpAmount('');
    setTopUpGoal(null);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftName.trim().slice(0, 80) || user.name;
    const firstName = cleanName.split(/\s+/)[0]?.slice(0, 40) || 'Siswa';
    const cleanCampus = draftCampus.trim().slice(0, 80) || 'UiTM Shah Alam';
    const paydayDay = Math.max(1, Math.min(28, Number.parseInt(draftPayday, 10) || 1));
    const parsedAllowance = draftAllowance.trim()
      ? Math.max(0, Number.parseFloat(draftAllowance) || 0)
      : 0;
    onUpdateProfile({
      name: cleanName,
      firstName,
      campus: cleanCampus,
      paydayDay,
      monthlyAllowance: parsedAllowance,
      carryOverEnabled: draftCarryOver,
    });
    setEditProfileOpen(false);
  };

  const reminderItems: Array<{ key: keyof ReminderPreferences; en: string; bm: string }> = [
    { key: 'budget80', en: '80% of monthly budget used', bm: '80% bajet bulanan digunakan' },
    { key: 'overDailyLimit', en: 'Over daily safe-to-spend limit', bm: 'Melebihi had harian selamat' },
    { key: 'monthEnd3Days', en: 'Month ending in 3 days', bm: 'Hujung bulan dalam 3 hari' },
    { key: 'unpaidSplitBill', en: 'Unpaid split-bill reminders', bm: 'Peringatan bil kongsi belum selesai' },
    { key: 'recurringTomorrow', en: 'Recurring bill due tomorrow', bm: 'Bil berulang esok' },
  ];

  return (
    <>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] leading-9 tracking-[-0.015em] font-bold text-on-surface">
          {t(lang, 'income_budget')}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton lang={lang} />
          <button
            type="button"
            onClick={() => exportExpensesToCsv(expenses, `siswabajet-all-${today.dateKey}.csv`)}
            disabled={expenses.length === 0}
            className="min-h-[38px] px-3.5 rounded-full glass-card text-xs font-semibold text-on-surface hover:bg-surface-container/60 inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download size={14} />
            <span>{lang === 'bm' ? 'Eksport CSV' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Monthly Net Free-to-Spend Summary */}
      <section className="glass-card rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-on-surface-variant">
            {t(lang, 'monthly_net_free')}
          </span>
          <div className="text-[36px] leading-[44px] font-bold text-primary tabular-nums mt-1">
            {formatRM(netFreeToSpend)}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 bg-surface-container-low/70 px-4 py-3 rounded-xl border border-outline-variant/30 text-xs">
          <div>
            <p className="text-on-surface-variant">{t(lang, 'income')}</p>
            <p className="text-sm font-bold text-on-surface tabular-nums">{formatRM(totalIncome)}</p>
          </div>
          <span className="text-base font-bold text-outline">−</span>
          <div>
            <p className="text-on-surface-variant">{t(lang, 'commitments')}</p>
            <p className="text-sm font-bold text-on-surface tabular-nums">
              {formatRM(totalCommitments)}
            </p>
          </div>
        </div>
      </section>

      {/* Income Tracking & Fixed Commitments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Income Sources */}
        <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold text-on-surface">{t(lang, 'income_sources')}</h2>
              <p className="text-xs text-on-surface-variant tabular-nums">
                Total {formatRM(totalIncome)}/{lang === 'en' ? 'month' : 'bulan'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIncName('');
                setIncAmount('');
                setIncError(null);
                setIncDateKey(today.dateKey);
                setAddIncomeOpen(true);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1"
            >
              <Plus size={15} />
              <span>{t(lang, 'add')}</span>
            </button>
          </div>

          {user.monthlyAllowance > 0 && incomeSources.every((s) => !s.isRecurring) && (
            <div className="p-3 rounded-xl bg-primary-fixed/30 border border-primary/20 flex items-center justify-between text-xs">
              <span className="font-semibold text-on-surface">
                {lang === 'bm' ? 'Elaun Bulanan Asas' : 'Base Monthly Allowance'}
              </span>
              <span className="font-bold text-primary tabular-nums">
                {formatRM(user.monthlyAllowance)}
              </span>
            </div>
          )}

          {incomeSources.length === 0 ? (
            <p className="text-xs text-on-surface-variant py-3">
              {lang === 'en'
                ? 'Add PTPTN, JPA, MARA, family allowance, or part-time income separately from expenses.'
                : 'Tambah PTPTN, JPA, MARA, elaun keluarga, atau kerja sambilan berasingan daripada belanja.'}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {incomeSources.map((src) => (
                <div
                  key={src.id}
                  className="p-3.5 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-success/15 text-success flex items-center justify-center shrink-0">
                      <Wallet size={17} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">{src.name}</p>
                      <p className="text-[11px] text-on-surface-variant">
                        {src.isRecurring
                          ? lang === 'bm'
                            ? 'Bulanan berulang'
                            : 'Monthly recurring'
                          : formatShortDate(src.dateKey, lang)}
                        {src.isSemesterSmoothed && src.semesterMonths
                          ? ` · ${src.semesterMonths} mo smoothed`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-success tabular-nums">
                      +{formatRM(src.monthlyAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteIncome(src.id)}
                      className="w-8 h-8 rounded-lg text-outline hover:text-danger flex items-center justify-center"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Fixed Commitments */}
        <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold text-on-surface">
                {t(lang, 'fixed_commitments')}
              </h2>
              <p className="text-xs text-on-surface-variant tabular-nums">
                Total {formatRM(totalCommitments)}/{lang === 'en' ? 'month' : 'bulan'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraftCommitments(commitments);
                setNewComName('');
                setNewComAmount('');
                setEditCommitmentsOpen(true);
              }}
              className="w-9 h-9 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-primary flex items-center justify-center hover:bg-surface-container"
            >
              <Edit3 size={16} />
            </button>
          </div>

          {commitments.length === 0 ? (
            <p className="text-xs text-on-surface-variant py-3">
              {lang === 'en'
                ? 'Add monthly fixed commitments like room rent, WiFi, or phone plan.'
                : 'Tambah komitmen tetap bulanan seperti sewa bilik, WiFi, atau pelan telefon.'}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {commitments.map((c) => (
                <div
                  key={c.id}
                  className="py-2.5 px-3.5 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex items-center justify-between"
                >
                  <span className="text-sm font-medium text-on-surface">{c.name}</span>
                  <span className="text-sm font-semibold text-on-surface tabular-nums">
                    {formatRM(c.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Categories & Monthly Limits + Recurring Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Categories Manager */}
        <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tag size={18} className="text-primary" />
              <h2 className="text-[18px] font-semibold text-on-surface">
                {lang === 'bm' ? 'Kategori & Had Bajet' : 'Categories & Budget Limits'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => openCategoryModal()}
              className="min-h-[38px] px-3 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus size={14} />
              <span>{lang === 'bm' ? 'Kategori' : 'Custom'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="p-3 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: cat.color || '#00685f' }}
                  >
                    <CategoryIcon icon={cat.icon} size={15} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-on-surface truncate">
                      {translateCategory(lang, cat.name, cat.nameBm)}
                    </p>
                    <p className="text-[11px] text-on-surface-variant tabular-nums">
                      {cat.monthlyBudget > 0
                        ? `${formatRM(cat.monthlyBudget)}/${lang === 'bm' ? 'bln' : 'mo'}`
                        : lang === 'bm'
                          ? 'Tiada had'
                          : 'No limit'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openCategoryModal(cat)}
                    className="w-7 h-7 rounded-lg text-outline hover:text-primary flex items-center justify-center"
                  >
                    <Edit3 size={14} />
                  </button>
                  {!cat.isDefault && (
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat.id)}
                      className="w-7 h-7 rounded-lg text-outline hover:text-danger flex items-center justify-center"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recurring Transactions */}
        <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Repeat size={18} className="text-primary" />
              <h2 className="text-[18px] font-semibold text-on-surface">
                {lang === 'bm' ? 'Transaksi Berulang' : 'Recurring Transactions'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setRecTitle('');
                setRecAmount('');
                setRecNextDate(today.dateKey);
                setRecError(null);
                setRecModalOpen(true);
              }}
              className="min-h-[38px] px-3 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus size={14} />
              <span>{t(lang, 'add')}</span>
            </button>
          </div>

          {recurringItems.length === 0 ? (
            <p className="text-xs text-on-surface-variant py-3">
              {lang === 'bm'
                ? 'Jadualkan sewa, langganan, atau elaun mingguan supaya direkod secara automatik.'
                : 'Schedule rent, subscriptions, or weekly allowance so transactions are created automatically on due date.'}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {recurringItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-on-surface truncate">
                      {item.title} ·{' '}
                      <span className={item.kind === 'income' ? 'text-success' : 'text-danger'}>
                        {item.kind === 'income' ? '+' : '-'}
                        {formatRM(item.amount)}
                      </span>
                    </p>
                    <p className="text-[11px] text-on-surface-variant">
                      {item.frequency === 'weekly'
                        ? lang === 'bm'
                          ? 'Mingguan'
                          : 'Weekly'
                        : lang === 'bm'
                          ? 'Bulanan'
                          : 'Monthly'}{' '}
                      · {lang === 'bm' ? 'Seterusnya' : 'Next'}: {item.nextDueDateKey}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveRecurring(
                          {
                            ...item,
                            active: !item.active,
                            nextDueDateKey:
                              item.nextDueDateKey < today.dateKey
                                ? item.frequency === 'weekly'
                                  ? addDaysToDateKey(today.dateKey, 7)
                                  : computeNextMonthlyDateKey(today.dateKey, item.dayOfMonth)
                                : item.nextDueDateKey,
                          },
                          false,
                        )
                      }
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        item.active
                          ? 'bg-success/15 text-success'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {item.active ? (lang === 'bm' ? 'Aktif' : 'Active') : lang === 'bm' ? 'Jeda' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecurring(item.id)}
                      className="w-7 h-7 rounded-lg text-outline hover:text-danger flex items-center justify-center"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Savings Goals + Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Savings Goals */}
        <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target size={18} className="text-primary" />
              <h2 className="text-[18px] font-semibold text-on-surface">{t(lang, 'savings_goal')}</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setGoalTitle('');
                setGoalTarget('');
                setGoalDate('');
                setGoalError(null);
                setGoalModalOpen(true);
              }}
              className="min-h-[38px] px-3 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus size={14} />
              <span>{lang === 'bm' ? 'Sasaran' : 'New Goal'}</span>
            </button>
          </div>

          {savingsGoals.length === 0 ? (
            <p className="text-xs text-on-surface-variant py-3">
              {lang === 'bm'
                ? 'Cipta tabung simpanan untuk komputer riba, kecemasan, atau yuran semester.'
                : 'Create a savings goal with a target date for emergencies, laptop, or semester fees.'}
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {savingsGoals.map((g) => {
                const pct =
                  g.targetAmount > 0
                    ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                    : 0;
                return (
                  <div
                    key={g.id}
                    className="p-3.5 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-on-surface">{g.title}</p>
                        <p className="text-[11px] text-on-surface-variant tabular-nums">
                          {formatRM(g.currentAmount)} / {formatRM(g.targetAmount)} ({pct}%)
                          {g.targetDateKey ? ` · ${g.targetDateKey}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setTopUpGoal(g);
                            setTopUpAmount('');
                            setTopUpError(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-primary-fixed text-on-primary-fixed-variant text-xs font-semibold hover:opacity-90"
                        >
                          + {lang === 'bm' ? 'Tambah' : 'Top Up'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSavingsGoal(g.id)}
                          className="w-7 h-7 rounded-lg text-outline hover:text-danger flex items-center justify-center"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                      <div className="h-full rounded-full bg-success" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Reminders & Preferences */}
        <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-primary" />
            <h2 className="text-[18px] font-semibold text-on-surface">
              {lang === 'bm' ? 'Peringatan & Pilihan' : 'Reminders & Preferences'}
            </h2>
          </div>

          <div className="flex flex-col gap-2.5">
            {reminderItems.map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 py-1.5 cursor-pointer text-xs font-medium text-on-surface"
              >
                <span>{lang === 'bm' ? item.bm : item.en}</span>
                <input
                  type="checkbox"
                  checked={user.reminderPrefs?.[item.key] ?? true}
                  onChange={(e) =>
                    onUpdateReminderPrefs({
                      ...(user.reminderPrefs ?? {
                        budget80: true,
                        overDailyLimit: true,
                        monthEnd3Days: true,
                        unpaidSplitBill: true,
                        recurringTomorrow: true,
                      }),
                      [item.key]: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded text-primary"
                />
              </label>
            ))}

            <div className="pt-2 border-t border-outline-variant/30 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-on-surface">
                {lang === 'bm'
                  ? 'Bawa baki bulan lepas ke bulan baharu'
                  : 'Carry over unspent balance to next month'}
              </span>
              <input
                type="checkbox"
                checked={user.carryOverEnabled}
                onChange={(e) => onToggleCarryOver(e.target.checked)}
                className="h-4 w-4 rounded text-primary"
              />
            </div>

            <div className="pt-2 border-t border-outline-variant/30 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleTheme}
                className="min-h-[38px] px-3.5 rounded-xl bg-surface-container-low text-xs font-semibold text-on-surface inline-flex items-center gap-1.5"
              >
                {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                <span>
                  {theme === 'dark'
                    ? lang === 'bm'
                      ? 'Mod Cerah'
                      : 'Light Mode'
                    : lang === 'bm'
                      ? 'Mod Gelap'
                      : 'Dark Mode'}
                </span>
              </button>
              <button
                type="button"
                onClick={onToggleLang}
                className="min-h-[38px] px-3.5 rounded-xl bg-surface-container-low text-xs font-semibold text-on-surface"
              >
                {lang === 'bm' ? 'Bahasa: BM' : 'Language: EN'}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Profile, Sign Out & Delete Account */}
      <section className="glass-card rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center text-base font-bold shrink-0">
            {user.name
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0].toUpperCase())
              .join('') || 'SB'}
          </div>
          <div>
            <h3 className="text-base font-bold text-on-surface">{user.name}</h3>
            <p className="text-xs text-on-surface-variant">
              {user.email} · {user.campus}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setDraftName(user.name);
              setDraftCampus(user.campus);
              setDraftPayday(String(user.paydayDay || 1));
              setDraftAllowance(user.monthlyAllowance > 0 ? user.monthlyAllowance.toFixed(2) : '');
              setDraftCarryOver(user.carryOverEnabled);
              setEditProfileOpen(true);
            }}
            className="min-h-[40px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container inline-flex items-center gap-1.5"
          >
            <Edit3 size={14} />
            <span>{lang === 'en' ? 'Edit Profile' : 'Sunting Profil'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDeleteAcctError(null);
              setDeleteAcctOpen(true);
            }}
            className="min-h-[40px] px-4 rounded-xl bg-error-container/50 text-danger text-xs font-semibold hover:bg-error-container inline-flex items-center gap-1.5"
          >
            <Trash2 size={14} />
            <span>{lang === 'bm' ? 'Padam Akaun' : 'Delete Account'}</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[40px] px-4 rounded-xl border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-container inline-flex items-center gap-1.5"
          >
            <LogOut size={14} />
            <span>{t(lang, 'sign_out')}</span>
          </button>
        </div>
      </section>

      {/* Modals */}
      {addIncomeOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddIncomeOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveIncome}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'en' ? 'Add Income' : 'Tambah Pendapatan'}
              </h3>
              <button
                type="button"
                onClick={() => setAddIncomeOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={incName}
              onChange={(e) => setIncName(e.target.value)}
              placeholder={lang === 'en' ? 'e.g. PTPTN / Family Allowance' : 'cth. PTPTN / Elaun'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={incType}
                onChange={(e) => setIncType(e.target.value as IncomeSourceType)}
                className="min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-xs font-semibold"
              >
                <option value="allowance">{lang === 'bm' ? 'Elaun Keluarga' : 'Allowance'}</option>
                <option value="ptptn">PTPTN</option>
                <option value="jpa">JPA</option>
                <option value="mara">MARA</option>
                <option value="part_time">{lang === 'bm' ? 'Sambilan' : 'Part-time'}</option>
                <option value="other">{lang === 'bm' ? 'Lain-lain' : 'Other'}</option>
              </select>
              <input
                type="date"
                value={incDateKey}
                onChange={(e) => setIncDateKey(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-xs"
              />
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs font-bold text-on-surface-variant">RM</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={incAmount}
                onChange={(e) => {
                  setIncError(null);
                  setIncAmount(sanitizeDecimalDraft(e.target.value));
                }}
                className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm font-bold tabular-nums"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={incRecurring}
                onChange={(e) => setIncRecurring(e.target.checked)}
                className="rounded text-primary"
              />
              <span>{lang === 'bm' ? 'Berulang setiap bulan' : 'Repeats monthly'}</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={incSmoothed}
                onChange={(e) => setIncSmoothed(e.target.checked)}
                className="rounded text-primary"
              />
              <span>
                {lang === 'en'
                  ? 'Lump-sum semester allowance (smooth over months)'
                  : 'Elaun semester sekali gus (bahagi ikut bulan)'}
              </span>
            </label>
            {incSmoothed && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-on-surface-variant">
                  {lang === 'en' ? 'Months:' : 'Bulan:'}
                </span>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={incSemMonths}
                  onChange={(e) => setIncSemMonths(e.target.value)}
                  className="w-20 min-h-[36px] px-2.5 rounded-lg bg-surface-container-low border border-outline-variant text-xs tabular-nums"
                />
              </div>
            )}
            {incError && <p className="text-xs font-semibold text-danger">{incError}</p>}
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Save Income' : 'Simpan Pendapatan'}
            </button>
          </form>
        </div>
      )}

      {catModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCatModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveCategorySubmit}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {editingCat
                  ? lang === 'bm'
                    ? 'Sunting Kategori'
                    : 'Edit Category'
                  : lang === 'bm'
                    ? 'Tambah Kategori Baharu'
                    : 'Add Custom Category'}
              </h3>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Nama Kategori' : 'Category Name'}
              </label>
              <input
                type="text"
                required
                disabled={Boolean(editingCat?.isDefault)}
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Printing / Dobi"
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Had Bajet Bulanan (RM, pilihan)' : 'Monthly Budget Limit (RM, optional)'}
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs font-bold text-on-surface-variant">RM</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={catBudget}
                  onChange={(e) => {
                    setCatError(null);
                    setCatBudget(sanitizeDecimalDraft(e.target.value));
                  }}
                  className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <span className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                {lang === 'bm' ? 'Ikon & Warna' : 'Icon & Color'}
              </span>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {CATEGORY_ICON_OPTIONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setCatIcon(ic)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                      catIcon === ic
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40'
                    }`}
                  >
                    <CategoryIcon icon={ic} size={15} />
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {COLOR_SWATCHES.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setCatColor(col)}
                    className={`w-6 h-6 rounded-full border-2 ${
                      catColor === col ? 'border-on-surface scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>
            {catError && <p className="text-xs font-semibold text-danger">{catError}</p>}
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Simpan Kategori' : 'Save Category'}
            </button>
          </form>
        </div>
      )}

      {editCommitmentsOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditCommitmentsOpen(false);
          }}
        >
          <div className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">{t(lang, 'fixed_commitments')}</h3>
              <button
                type="button"
                onClick={() => setEditCommitmentsOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {draftCommitments.map((c) => (
                <div key={c.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) =>
                      setDraftCommitments((prev) =>
                        prev.map((item) =>
                          item.id === c.id ? { ...item, name: e.target.value } : item,
                        ),
                      )
                    }
                    className="flex-1 min-h-[38px] px-2.5 rounded-lg bg-surface-container-low border border-outline-variant text-xs"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={c.amount}
                    onChange={(e) =>
                      setDraftCommitments((prev) =>
                        prev.map((item) =>
                          item.id === c.id
                            ? { ...item, amount: Number.parseFloat(e.target.value) || 0 }
                            : item,
                        ),
                      )
                    }
                    className="w-24 min-h-[38px] px-2.5 rounded-lg bg-surface-container-low border border-outline-variant text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraftCommitments((prev) => prev.filter((item) => item.id !== c.id))
                    }
                    className="w-8 h-8 rounded-lg text-outline hover:text-danger flex items-center justify-center"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/30">
              <input
                type="text"
                value={newComName}
                onChange={(e) => setNewComName(e.target.value)}
                placeholder={lang === 'en' ? 'New commitment' : 'Komitmen baharu'}
                className="flex-1 min-h-[38px] px-2.5 rounded-lg bg-surface-container-low border border-outline-variant text-xs"
              />
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={newComAmount}
                onChange={(e) => setNewComAmount(sanitizeDecimalDraft(e.target.value))}
                className="w-24 min-h-[38px] px-2.5 rounded-lg bg-surface-container-low border border-outline-variant text-xs tabular-nums"
              />
              <button
                type="button"
                onClick={() => {
                  const check = validateAmountInput(newComAmount, lang);
                  if (!newComName.trim() || !check.valid) return;
                  setDraftCommitments((prev) => [
                    ...prev,
                    {
                      id: `com-${Date.now()}`,
                      name: newComName.trim(),
                      amount: check.value,
                      icon: 'event_repeat',
                      iconColorClass: 'text-primary',
                    },
                  ]);
                  setNewComName('');
                  setNewComAmount('');
                }}
                className="min-h-[38px] px-3 rounded-lg bg-surface-container text-primary text-xs font-semibold"
              >
                + {t(lang, 'add')}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onUpdateCommitments(draftCommitments);
                setEditCommitmentsOpen(false);
              }}
              className="min-h-[42px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Save Commitments' : 'Simpan Komitmen'}
            </button>
          </div>
        </div>
      )}

      {recModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRecModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveRecurringSubmit}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'bm' ? 'Tambah Transaksi Berulang' : 'New Recurring Transaction'}
              </h3>
              <button
                type="button"
                onClick={() => setRecModalOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRecKind('expense')}
                className={`min-h-[38px] rounded-xl text-xs font-semibold ${
                  recKind === 'expense'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant'
                }`}
              >
                {lang === 'bm' ? 'Perbelanjaan' : 'Expense'}
              </button>
              <button
                type="button"
                onClick={() => setRecKind('income')}
                className={`min-h-[38px] rounded-xl text-xs font-semibold ${
                  recKind === 'income'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant'
                }`}
              >
                {lang === 'bm' ? 'Pendapatan / Elaun' : 'Income / Allowance'}
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={recTitle}
              onChange={(e) => setRecTitle(e.target.value)}
              placeholder={lang === 'bm' ? 'cth. Sewa Bilik / Spotify' : 'e.g. Room Rent / Spotify'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
            />
            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs font-bold text-on-surface-variant">RM</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={recAmount}
                onChange={(e) => {
                  setRecError(null);
                  setRecAmount(sanitizeDecimalDraft(e.target.value));
                }}
                className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm font-bold tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={recFreq}
                onChange={(e) => setRecFreq(e.target.value as 'weekly' | 'monthly')}
                className="min-h-[40px] px-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-xs font-semibold"
              >
                <option value="monthly">{lang === 'bm' ? 'Bulanan' : 'Monthly'}</option>
                <option value="weekly">{lang === 'bm' ? 'Mingguan' : 'Weekly'}</option>
              </select>
              <input
                type="date"
                value={recNextDate}
                onChange={(e) => setRecNextDate(e.target.value)}
                className="min-h-[40px] px-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-xs"
              />
            </div>
            {recKind === 'expense' && (
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={recCat}
                  onChange={(e) => setRecCat(e.target.value)}
                  className="min-h-[40px] px-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-xs font-semibold"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {translateCategory(lang, c.name, c.nameBm)}
                    </option>
                  ))}
                </select>
                <select
                  value={recPm}
                  onChange={(e) => setRecPm(e.target.value as PaymentMethod)}
                  className="min-h-[40px] px-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-xs font-semibold"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {recError && <p className="text-xs font-semibold text-danger">{recError}</p>}
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Simpan Jadual' : 'Save Schedule'}
            </button>
          </form>
        </div>
      )}

      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGoalModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveGoalSubmit}
            className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'bm' ? 'Sasaran Simpanan Baharu' : 'New Savings Goal'}
              </h3>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder={lang === 'bm' ? 'cth. Dana Kecemasan' : 'e.g. Emergency Tabung'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
            />
            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs font-bold text-on-surface-variant">RM</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={goalTarget}
                onChange={(e) => {
                  setGoalError(null);
                  setGoalTarget(sanitizeDecimalDraft(e.target.value));
                }}
                className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Tarikh Sasaran (pilihan)' : 'Target Date (optional)'}
              </label>
              <input
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-xs"
              />
            </div>
            {goalError && <p className="text-xs font-semibold text-danger">{goalError}</p>}
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Cipta Sasaran' : 'Create Goal'}
            </button>
          </form>
        </div>
      )}

      {topUpGoal && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTopUpGoal(null);
          }}
        >
          <form
            onSubmit={handleTopUpSubmit}
            className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-on-surface">
                {lang === 'bm' ? 'Tambah Simpanan' : 'Top Up'} · {topUpGoal.title}
              </h3>
              <button
                type="button"
                onClick={() => setTopUpGoal(null)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs font-bold text-on-surface-variant">RM</span>
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                placeholder="0.00"
                value={topUpAmount}
                onChange={(e) => {
                  setTopUpError(null);
                  setTopUpAmount(sanitizeDecimalDraft(e.target.value));
                }}
                className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-base font-bold tabular-nums"
              />
            </div>
            {topUpError && <p className="text-xs font-semibold text-danger">{topUpError}</p>}
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Simpan' : 'Add to Goal'}
            </button>
          </form>
        </div>
      )}

      {editProfileOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditProfileOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'en' ? 'Edit Student Profile' : 'Sunting Profil Pelajar'}
              </h3>
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'en' ? 'Display Name' : 'Nama Paparan'}
              </label>
              <input
                type="text"
                required
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'en' ? 'University / Campus' : 'Universiti / Kampus'}
              </label>
              <input
                type="text"
                required
                value={draftCampus}
                onChange={(e) => setDraftCampus(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'en' ? 'Payday Day (1–28)' : 'Hari Elaun (1–28)'}
                </label>
                <input
                  type="number"
                  min="1"
                  max="28"
                  required
                  value={draftPayday}
                  onChange={(e) => setDraftPayday(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'en' ? 'Base Allowance (RM)' : 'Elaun Asas (RM)'}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={draftAllowance}
                  onChange={(e) => setDraftAllowance(sanitizeDecimalDraft(e.target.value))}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm tabular-nums"
                />
              </div>
            </div>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Save Profile' : 'Simpan Profil'}
            </button>
          </form>
        </div>
      )}

      {deleteAcctOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingAcct) setDeleteAcctOpen(false);
          }}
        >
          <div className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-error-container text-danger flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <h3 className="text-base font-bold text-on-surface">
                {lang === 'bm' ? 'Padam Akaun Selama-lamanya?' : 'Permanently Delete Account?'}
              </h3>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {lang === 'bm'
                ? 'Semua perbelanjaan, pendapatan, kumpulan bil kongsi, dan profil anda akan dipadam daripada sistem dan tidak boleh dikembalikan.'
                : 'All of your expenses, income, split groups, savings goals, and profile data will be permanently erased.'}
            </p>
            {deleteAcctError && (
              <p className="text-xs font-semibold text-danger">{deleteAcctError}</p>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingAcct}
                onClick={() => setDeleteAcctOpen(false)}
                className="min-h-[40px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold"
              >
                {lang === 'bm' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={deletingAcct}
                onClick={async () => {
                  setDeletingAcct(true);
                  setDeleteAcctError(null);
                  try {
                    await onDeleteAccount();
                  } catch (err) {
                    setDeleteAcctError(
                      err instanceof Error ? err.message : 'Unable to delete account.',
                    );
                    setDeletingAcct(false);
                  }
                }}
                className="min-h-[40px] px-4 rounded-xl bg-danger text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60"
              >
                {deletingAcct
                  ? lang === 'bm'
                    ? 'Memadam...'
                    : 'Deleting...'
                  : lang === 'bm'
                    ? 'Padam Akaun'
                    : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
````

### FILE: src/components/CategoryIcon.tsx

````tsx
import React from 'react';
import {
  BookOpen,
  Bus,
  Coffee,
  Ellipsis,
  Gamepad2,
  GraduationCap,
  HeartPulse,
  Home,
  ShoppingBag,
  Smartphone,
  Tag,
  Utensils,
  Zap,
} from 'lucide-react';

export const CATEGORY_ICON_OPTIONS = [
  'utensils',
  'bus',
  'home',
  'zap',
  'book-open',
  'gamepad-2',
  'heart-pulse',
  'coffee',
  'shopping-bag',
  'smartphone',
  'graduation-cap',
  'tag',
  'ellipsis',
] as const;

interface CategoryIconProps {
  icon: string;
  size?: number;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  icon,
  size = 18,
  className = '',
}) => {
  switch (icon) {
    case 'utensils':
    case 'restaurant':
      return <Utensils size={size} className={className} />;
    case 'bus':
    case 'directions_bus':
      return <Bus size={size} className={className} />;
    case 'home':
      return <Home size={size} className={className} />;
    case 'zap':
    case 'bolt':
      return <Zap size={size} className={className} />;
    case 'book-open':
      return <BookOpen size={size} className={className} />;
    case 'gamepad-2':
      return <Gamepad2 size={size} className={className} />;
    case 'heart-pulse':
      return <HeartPulse size={size} className={className} />;
    case 'coffee':
      return <Coffee size={size} className={className} />;
    case 'shopping-bag':
    case 'shopping_cart':
    case 'shopping_basket':
      return <ShoppingBag size={size} className={className} />;
    case 'smartphone':
      return <Smartphone size={size} className={className} />;
    case 'graduation-cap':
      return <GraduationCap size={size} className={className} />;
    case 'ellipsis':
      return <Ellipsis size={size} className={className} />;
    default:
      return <Tag size={size} className={className} />;
  }
};
````

### FILE: src/components/DashboardView.tsx

````tsx
import React from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Info,
  PiggyBank,
  Plus,
  Receipt,
  Repeat,
  Rocket,
  ShoppingBag,
  Target,
  Users,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  formatMonthYearLabel,
  formatRM,
  getDynamicGreeting,
  normalizeCategoryName,
} from '../store';
import type {
  AppAlert,
  CategoryBudget,
  Expense,
  Language,
  NavTab,
  SavingsGoal,
} from '../types';
import { CategoryIcon } from './CategoryIcon';

interface DashboardViewProps {
  lang: Language;
  firstName: string;
  campus: string;
  now: Date;
  selectedMonthKey: string;
  onboardingCompleted: boolean;
  dailySafeToSpend: number;
  leftToday: number;
  daysLeft: number;
  monthProgressPct: number;
  totalIncome: number;
  totalCommitments: number;
  totalSpent: number;
  remaining: number;
  carryOverAmount: number;
  totalOwed: number;
  activeGroupCount: number;
  categories: CategoryBudget[];
  categoryTotals: Record<string, number>;
  savingsGoals: SavingsGoal[];
  recentExpenses: Expense[];
  alerts: AppAlert[];
  onNavigate: (tab: NavTab) => void;
  onOpenQuickAdd: () => void;
  onOpenOnboarding: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  firstName,
  campus,
  now,
  selectedMonthKey,
  onboardingCompleted,
  dailySafeToSpend,
  leftToday,
  daysLeft,
  monthProgressPct,
  totalIncome,
  totalCommitments,
  totalSpent,
  remaining,
  carryOverAmount,
  totalOwed,
  activeGroupCount,
  categories,
  categoryTotals,
  savingsGoals,
  recentExpenses,
  alerts,
  onNavigate,
  onOpenQuickAdd,
  onOpenOnboarding,
}) => {
  const isOnTrack = leftToday >= 0;
  const budgetedCategories = categories.filter(
    (c) => c.monthlyBudget > 0 || (categoryTotals[c.name] ?? 0) > 0,
  );
  const monthLabel = formatMonthYearLabel(selectedMonthKey, lang);

  return (
    <>
      {/* Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-[28px] leading-9 tracking-[-0.015em] font-bold text-on-surface">
            {getDynamicGreeting(lang, now)}, {firstName}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            {monthLabel} · {campus}
            {carryOverAmount > 0 && (
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-success/15 text-success text-[11px] font-semibold tabular-nums">
                +{formatRM(carryOverAmount)} {lang === 'bm' ? 'bawa hadapan' : 'carried over'}
              </span>
            )}
          </p>
        </div>
      </section>

      {/* Onboarding Banner if not completed */}
      {!onboardingCompleted && totalIncome === 0 && (
        <section className="glass-card rounded-2xl p-6 border border-primary/25 bg-primary-fixed/25 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-sm">
              <Rocket size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-on-surface">
                {lang === 'en'
                  ? 'Set up your monthly allowance to start tracking'
                  : 'Tetapkan elaun bulanan anda untuk mula menjejak'}
              </h2>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed max-w-xl">
                {lang === 'en'
                  ? 'Enter your PTPTN, JPA, MARA, or family allowance in RM so SiswaBajet can calculate your daily safe-to-spend balance automatically.'
                  : 'Masukkan elaun PTPTN, JPA, MARA atau keluarga anda dalam RM supaya SiswaBajet boleh mengira baki selamat dibelanja harian secara automatik.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="min-h-[42px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-all whitespace-nowrap shadow-sm shrink-0"
          >
            {lang === 'en' ? 'Quick Setup (15s)' : 'Tetapan Pantas (15s)'}
          </button>
        </section>
      )}

      {/* In-App Alerts */}
      {alerts.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {alerts.slice(0, 2).map((al) => (
            <button
              key={al.id}
              type="button"
              onClick={() => al.actionTab && onNavigate(al.actionTab)}
              className={`glass-card rounded-xl p-4 text-left flex items-start gap-3 border transition-all hover:opacity-95 ${
                al.tone === 'danger'
                  ? 'border-danger/35 bg-error-container/40'
                  : al.tone === 'warning'
                    ? 'border-warning/35 bg-secondary-fixed/40'
                    : 'border-primary/25 bg-primary-fixed/20'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  al.tone === 'danger'
                    ? 'bg-danger/15 text-danger'
                    : al.tone === 'warning'
                      ? 'bg-warning/20 text-warning'
                      : 'bg-primary/15 text-primary'
                }`}
              >
                {al.tone === 'info' ? <Info size={18} /> : <AlertTriangle size={18} />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-on-surface">{al.title}</p>
                <p className="text-xs text-on-surface-variant mt-0.5 leading-snug">{al.message}</p>
              </div>
            </button>
          ))}
        </section>
      )}

      {/* Top Row: Bento Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Hero Card: Daily Safe-to-Spend */}
        <div className="lg:col-span-7 glass-card rounded-xl p-6 flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'daily_safe')}
              </span>
              <div className="mt-1">
                <span className="text-[38px] sm:text-[42px] leading-[48px] tracking-[-0.02em] font-bold text-on-surface tabular-nums">
                  {formatRM(dailySafeToSpend)}
                </span>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${
                isOnTrack ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'
              }`}
            >
              {isOnTrack ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
              <span>{isOnTrack ? t(lang, 'on_track') : t(lang, 'watch_pace')}</span>
            </span>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between glass-card rounded-xl px-4 py-2.5 bg-surface-container-lowest/60">
              <div className="flex items-center gap-2 text-on-surface-variant text-sm">
                <Calendar size={16} className="text-primary" />
                <span>{t(lang, 'left_today')}</span>
              </div>
              <span
                className={`text-sm font-semibold tabular-nums ${
                  leftToday >= 0 ? 'text-primary' : 'text-danger'
                }`}
              >
                {formatRM(leftToday)}
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {t(lang, 'month_progress')}
                </span>
                <span className="text-xs font-semibold text-on-surface tabular-nums">
                  {daysLeft} {lang === 'en' ? 'days left' : 'hari lagi'}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${monthProgressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2x2 Summary Cards */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:opacity-95 transition-all"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'income')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-success/15 text-success flex items-center justify-center shrink-0">
                <ArrowDownRight size={17} />
              </div>
            </div>
            <span className="text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
              {formatRM(totalIncome)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:opacity-95 transition-all"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'commitments')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0">
                <Repeat size={16} />
              </div>
            </div>
            <span className="text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
              {formatRM(totalCommitments)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:opacity-95 transition-all"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'spent')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-danger/15 text-danger flex items-center justify-center shrink-0">
                <ShoppingBag size={16} />
              </div>
            </div>
            <span className="text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
              {formatRM(totalSpent)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('insights')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:opacity-95 transition-all"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'remaining')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <PiggyBank size={17} />
              </div>
            </div>
            <span
              className={`text-[18px] leading-6 font-semibold tabular-nums ${
                remaining >= 0 ? 'text-primary' : 'text-danger'
              }`}
            >
              {formatRM(remaining)}
            </span>
          </button>
        </div>
      </section>

      {/* Category Budgets Progress Bars (Green -> Yellow -> Red) */}
      <section className="glass-card rounded-xl p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
              {lang === 'bm' ? 'Bajet Kategori' : 'Category Budgets'}
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              {lang === 'bm'
                ? 'Pantau had perbelanjaan kategori bulan ini'
                : 'Track spending against monthly category limits'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
          >
            {lang === 'bm' ? 'Urus Bajet' : 'Edit Limits'}
          </button>
        </div>

        {budgetedCategories.length === 0 ? (
          <p className="text-xs text-on-surface-variant py-2">
            {lang === 'bm'
              ? 'Belum ada had bajet kategori ditetapkan atau belanja bulan ini.'
              : 'No category limits or spending recorded for this month yet.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {budgetedCategories.map((cat) => {
              const spentAmt = categoryTotals[cat.name] ?? 0;
              const limit = cat.monthlyBudget;
              const pct = limit > 0 ? Math.min(100, Math.round((spentAmt / limit) * 100)) : 0;
              const barColor =
                limit <= 0
                  ? 'bg-primary'
                  : spentAmt >= limit
                    ? 'bg-danger'
                    : pct >= 70
                      ? 'bg-warning'
                      : 'bg-success';
              return (
                <div
                  key={cat.id}
                  className="p-3.5 rounded-xl bg-surface-container-lowest/70 border border-outline-variant/30 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: cat.color || '#00685f' }}
                      >
                        <CategoryIcon icon={cat.icon} size={14} />
                      </span>
                      <span className="font-semibold text-on-surface truncate">
                        {translateCategory(lang, cat.name, cat.nameBm)}
                      </span>
                    </div>
                    <span className="font-semibold tabular-nums text-on-surface shrink-0">
                      {formatRM(spentAmt)}
                      {limit > 0 ? ` / ${formatRM(limit)}` : ''}
                    </span>
                  </div>
                  {limit > 0 && (
                    <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Savings Goals Preview (if user created any) */}
      {savingsGoals.length > 0 && (
        <section className="glass-card rounded-xl p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target size={18} className="text-primary" />
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                {t(lang, 'savings_goal')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-xs font-semibold text-primary hover:underline"
            >
              {lang === 'bm' ? 'Urus Tabung' : 'Manage Goals'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savingsGoals.slice(0, 4).map((g) => {
              const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
              return (
                <div
                  key={g.id}
                  className="p-3.5 rounded-xl bg-surface-container-lowest/70 border border-outline-variant/30 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-on-surface truncate">{g.title}</span>
                    <span className="text-primary tabular-nums">{pct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div className="h-full rounded-full bg-success" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-on-surface-variant tabular-nums">
                    <span>
                      {formatRM(g.currentAmount)} / {formatRM(g.targetAmount)}
                    </span>
                    {g.targetDateKey && <span>{g.targetDateKey}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Split Bill Banner */}
      <section className="glass-card rounded-xl p-4 bg-secondary-fixed/50 border border-secondary-container/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-secondary-container/30 text-on-secondary-container flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div>
            {totalOwed > 0 ? (
              <p className="text-sm font-semibold text-on-secondary-fixed">
                {lang === 'en' ? (
                  <>
                    Unsettled group splits:{' '}
                    <span className="tabular-nums font-bold">{formatRM(totalOwed)}</span> across{' '}
                    {activeGroupCount} groups
                  </>
                ) : (
                  <>
                    Bil kongsi belum selesai:{' '}
                    <span className="tabular-nums font-bold">{formatRM(totalOwed)}</span> di{' '}
                    {activeGroupCount} kumpulan
                  </>
                )}
              </p>
            ) : (
              <p className="text-sm font-semibold text-on-secondary-fixed">
                {lang === 'en'
                  ? 'All housemate group bills are settled for now!'
                  : 'Semua bil kumpulan rakan serumah telah selesai buat masa ini!'}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('groups')}
          className="min-h-[42px] px-4 rounded-xl bg-secondary-container text-on-secondary-fixed text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 shrink-0 whitespace-nowrap"
        >
          <span>{t(lang, 'view_groups')}</span>
          <ArrowRight size={15} />
        </button>
      </section>

      {/* Recent Expenses */}
      <section className="glass-card rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
            {t(lang, 'recent_expenses')} ({monthLabel})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="min-h-[40px] px-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t(lang, 'see_all')}</span>
            <ChevronRight size={16} />
          </button>
        </div>

        {recentExpenses.length === 0 ? (
          <div className="py-8 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center">
              <Receipt size={22} />
            </div>
            <p className="text-sm font-medium text-on-surface-variant">
              {lang === 'en'
                ? `No expenses logged yet in ${monthLabel}.`
                : `Tiada perbelanjaan direkodkan lagi dalam ${monthLabel}.`}
            </p>
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="min-h-[40px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1.5"
            >
              <Plus size={16} />
              <span>{t(lang, 'quick_add')}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {recentExpenses.slice(0, 5).map((expense) => {
              const normalized = normalizeCategoryName(expense.category);
              const cat = categories.find((c) => c.name === normalized);
              return (
                <div
                  key={expense.id}
                  className="min-h-[52px] flex items-center justify-between p-2.5 rounded-xl hover:bg-surface-container/50 transition-colors gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
                      style={{ backgroundColor: cat?.color || '#00685f' }}
                    >
                      <CategoryIcon icon={cat?.icon || 'tag'} size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">
                        {expense.description}
                      </p>
                      <p className="text-xs text-on-surface-variant truncate">
                        {translateCategory(lang, normalized, cat?.nameBm)} · {expense.dateLabel} ·{' '}
                        {expense.paymentMethod}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-danger tabular-nums whitespace-nowrap shrink-0">
                    -{formatRM(expense.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
};
````

### FILE: src/components/ErrorBoundary.tsx

````tsx
import React from 'react';
import { firebaseProjectInfo } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message || 'Unexpected error' };
  }

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const msg = this.state.errorMessage;
    const isQuotaError = msg.includes('Quota exceeded') || msg.includes('Free daily');
    const upgradeUrl = `https://console.firebase.google.com/project/${firebaseProjectInfo.projectId}/firestore/databases/${firebaseProjectInfo.firestoreDatabaseId}/data?openUpgradeDialog=true`;

    let displayDetail = msg;
    try {
      const parsed = JSON.parse(msg) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        displayDetail = `${parsed.error}${parsed.path ? ` (${parsed.operationType} ${parsed.path})` : ''}`;
      }
    } catch {
      // Plain error string
    }

    return (
      <div className="min-h-screen ambient-canvas flex items-center justify-center p-6">
        <div className="max-w-md w-full glass-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="w-12 h-12 rounded-xl bg-error-container text-danger flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]">error</span>
          </div>
          <h1 className="text-xl font-bold text-on-surface">
            {isQuotaError ? 'Firestore Daily Quota Reached' : 'Something went wrong'}
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed break-words">
            {isQuotaError
              ? 'Your Firestore free-tier daily quota has been reached and resets at midnight Pacific time.'
              : displayDetail}
          </p>
          {isQuotaError && (
            <a
              href={upgradeUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-primary hover:underline"
            >
              View Firestore Quota & Upgrade Options
            </a>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
          >
            Reload App
          </button>
        </div>
      </div>
    );
  }
}
````

### FILE: src/components/ExpensesView.tsx

````tsx
import React, { useMemo, useState } from 'react';
import {
  Download,
  Filter,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  addDaysToDateKey,
  exportExpensesToCsv,
  formatGroupDateHeading,
  formatRM,
  getMalaysiaDateParts,
  normalizeCategoryName,
  PAYMENT_METHODS,
} from '../store';
import type { CategoryBudget, Expense, Language, PaymentMethod } from '../types';
import { CategoryIcon } from './CategoryIcon';

type PeriodMode = 'day' | 'week' | 'month' | 'year';

interface ExpensesViewProps {
  lang: Language;
  expenses: Expense[];
  categories: CategoryBudget[];
  selectedMonthKey: string;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onOpenQuickAdd: () => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  lang,
  expenses,
  categories,
  selectedMonthKey,
  onEditExpense,
  onDeleteExpense,
  onOpenQuickAdd,
}) => {
  const today = getMalaysiaDateParts();
  const yesterdayKey = addDaysToDateKey(today.dateKey, -1);
  const weekAgoKey = addDaysToDateKey(today.dateKey, -6);

  const [periodMode, setPeriodMode] = useState<PeriodMode>('month');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [paymentFilter, setPaymentFilter] = useState<string>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minVal = minAmount ? Number.parseFloat(minAmount) : null;
    const maxVal = maxAmount ? Number.parseFloat(maxAmount) : null;
    const selectedYear = selectedMonthKey.slice(0, 4);

    return expenses.filter((e) => {
      if (periodMode === 'day' && e.dateKey !== today.dateKey) return false;
      if (periodMode === 'week' && (e.dateKey < weekAgoKey || e.dateKey > today.dateKey)) {
        return false;
      }
      if (periodMode === 'month' && e.monthKey !== selectedMonthKey) return false;
      if (periodMode === 'year' && !e.monthKey.startsWith(selectedYear)) return false;

      const normalizedCat = normalizeCategoryName(e.category);
      if (categoryFilter !== 'All' && normalizedCat !== categoryFilter) return false;
      if (paymentFilter !== 'All' && e.paymentMethod !== paymentFilter) return false;
      if (dateFrom && e.dateKey < dateFrom) return false;
      if (dateTo && e.dateKey > dateTo) return false;
      if (minVal !== null && Number.isFinite(minVal) && e.amount < minVal) return false;
      if (maxVal !== null && Number.isFinite(maxVal) && e.amount > maxVal) return false;

      if (q) {
        const hit =
          e.description.toLowerCase().includes(q) ||
          normalizedCat.toLowerCase().includes(q) ||
          e.paymentMethod.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    expenses,
    periodMode,
    today.dateKey,
    weekAgoKey,
    selectedMonthKey,
    categoryFilter,
    paymentFilter,
    dateFrom,
    dateTo,
    minAmount,
    maxAmount,
    search,
  ]);

  const filteredTotal = useMemo(
    () => filtered.reduce((acc, e) => acc + e.amount, 0),
    [filtered],
  );

  // Group transactions by dateKey (Today, Yesterday, or formatted date)
  const grouped = useMemo(() => {
    const map = new Map<string, Expense[]>();
    for (const exp of filtered) {
      const key = exp.dateKey || today.dateKey;
      const list = map.get(key);
      if (list) list.push(exp);
      else map.set(key, [exp]);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered, today.dateKey]);

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setPaymentFilter('All');
    setDateFrom('');
    setDateTo('');
    setMinAmount('');
    setMaxAmount('');
  };

  return (
    <>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 tracking-[-0.015em] font-bold text-on-surface">
            {t(lang, 'all_expenses')}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1 tabular-nums">
            {lang === 'en'
              ? `${filtered.length} transactions · Total ${formatRM(filteredTotal)}`
              : `${filtered.length} transaksi · Jumlah ${formatRM(filteredTotal)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => exportExpensesToCsv(filtered, `siswabajet-${selectedMonthKey}.csv`)}
            className="min-h-[42px] px-3.5 rounded-xl glass-card text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-surface-container-lowest disabled:opacity-50"
          >
            <Download size={15} />
            <span>{lang === 'bm' ? 'Eksport CSV' : 'Export CSV'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="min-h-[42px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm hover:bg-primary-container"
          >
            <Plus size={18} />
            <span>{t(lang, 'quick_add')}</span>
          </button>
        </div>
      </section>

      {/* Period Selector + Search + Advanced Filter Toggle */}
      <section className="glass-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Period Tabs: Day / Week / Month / Year */}
          <div className="inline-flex p-1 rounded-xl bg-surface-container-low border border-outline-variant/40 gap-1 shrink-0">
            {(
              [
                { id: 'day', en: 'Day', bm: 'Hari' },
                { id: 'week', en: 'Week', bm: 'Minggu' },
                { id: 'month', en: 'Month', bm: 'Bulan' },
                { id: 'year', en: 'Year', bm: 'Tahun' },
              ] as Array<{ id: PeriodMode; en: string; bm: string }>
            ).map((p) => {
              const active = periodMode === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriodMode(p.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-all ${
                    active
                      ? 'bg-surface-container-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {lang === 'bm' ? p.bm : p.en}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-lg">
            <div className="relative flex-1">
              <Search size={16} className="text-outline absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(lang, 'search_expenses')}
                className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={() => setFiltersExpanded((v) => !v)}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                filtersExpanded
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant'
              }`}
            >
              <Filter size={14} />
              <span>{lang === 'bm' ? 'Tapis' : 'Filters'}</span>
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              categoryFilter === 'All'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            {lang === 'bm' ? 'Semua' : 'All'}
          </button>
          {categories.map((cat) => {
            const active = categoryFilter === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.name)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                <CategoryIcon icon={cat.icon} size={13} />
                <span>{translateCategory(lang, cat.name, cat.nameBm)}</span>
              </button>
            );
          })}
        </div>

        {/* Expandable Advanced Filters */}
        {filtersExpanded && (
          <div className="pt-3 border-t border-outline-variant/30 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                {t(lang, 'payment_method')}
              </label>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="w-full min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
              >
                <option value="All">{lang === 'bm' ? 'Semua' : 'All'}</option>
                {PAYMENT_METHODS.map((pm: PaymentMethod) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Dari Tarikh' : 'From Date'}
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Hingga Tarikh' : 'To Date'}
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                Min (RM)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                className="w-full min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                Max (RM)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                className="w-full min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs tabular-nums"
              />
            </div>
          </div>
        )}
      </section>

      {/* Date-Grouped Transactions List */}
      <section className="glass-card rounded-2xl p-4 md:p-6">
        {grouped.length === 0 ? (
          <div className="py-12 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center">
              <Receipt size={22} />
            </div>
            <p className="text-sm font-semibold text-on-surface">
              {expenses.length === 0
                ? lang === 'en'
                  ? 'No expenses logged yet'
                  : 'Tiada perbelanjaan direkodkan lagi'
                : lang === 'en'
                  ? 'No matching expenses found'
                  : 'Tiada perbelanjaan sepadan'}
            </p>
            {expenses.length === 0 ? (
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="min-h-[40px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
              >
                {t(lang, 'quick_add')}
              </button>
            ) : (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[40px] px-4 rounded-xl bg-surface-container-low text-primary text-xs font-semibold hover:bg-surface-container"
              >
                {lang === 'en' ? 'Reset filters' : 'Tetap semula penapis'}
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {grouped.map(([dateKey, items]) => {
              const daySum = items.reduce((acc, i) => acc + i.amount, 0);
              return (
                <div key={dateKey} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between px-2 pb-1 border-b border-outline-variant/25">
                    <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                      {formatGroupDateHeading(dateKey, today.dateKey, yesterdayKey, lang)}
                    </span>
                    <span className="text-xs font-bold text-on-surface tabular-nums">
                      -{formatRM(daySum)}
                    </span>
                  </div>
                  <div className="divide-y divide-outline-variant/20">
                    {items.map((exp) => {
                      const normalized = normalizeCategoryName(exp.category);
                      const cat = categories.find((c) => c.name === normalized);
                      return (
                        <div
                          key={exp.id}
                          className="py-3 px-2 flex items-center justify-between gap-3 hover:bg-surface-container/35 rounded-xl transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
                              style={{ backgroundColor: cat?.color || '#00685f' }}
                            >
                              <CategoryIcon icon={cat?.icon || 'tag'} size={18} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-on-surface truncate">
                                {exp.description}
                              </p>
                              <p className="text-xs text-on-surface-variant truncate">
                                {translateCategory(lang, normalized, cat?.nameBm)} ·{' '}
                                {exp.paymentMethod}
                                {exp.isOneOff
                                  ? lang === 'en'
                                    ? ' · One-off'
                                    : ' · Sekali sahaja'
                                  : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-sm font-semibold text-danger tabular-nums whitespace-nowrap mr-1">
                              -{formatRM(exp.amount)}
                            </span>
                            <button
                              type="button"
                              aria-label={`Edit ${exp.description}`}
                              onClick={() => onEditExpense(exp)}
                              className="w-9 h-9 rounded-lg text-outline hover:text-primary hover:bg-primary-fixed/30 flex items-center justify-center transition-colors"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${exp.description}`}
                              onClick={() => onDeleteExpense(exp)}
                              className="w-9 h-9 rounded-lg text-outline hover:text-danger hover:bg-error-container/50 flex items-center justify-center transition-colors"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
};
````

### FILE: src/components/GroupsView.tsx

````tsx
import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Copy,
  History,
  Hourglass,
  MessageSquare,
  Plus,
  QrCode,
  Receipt,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { t } from '../i18n';
import { formatMonthYearLabel, formatRM, formatShortDate, sanitizeDecimalDraft } from '../store';
import type {
  GroupBill,
  GroupSettlement,
  Housemate,
  Language,
  SplitGroup,
} from '../types';
import { SplitBillWizard, type SplitBillDraft } from './SplitBillWizard';

interface GroupsViewProps {
  lang: Language;
  selectedMonthKey: string;
  groups: SplitGroup[];
  activeGroupId: string;
  groupBills: GroupBill[];
  settlements: GroupSettlement[];
  wizardOpen: boolean;
  wizardDraft?: SplitBillDraft | null;
  onSelectGroup: (groupId: string) => void;
  onCreateGroup: (group: SplitGroup) => void;
  onDeleteGroup: (groupId: string) => Promise<void>;
  onAddMember: (groupId: string, member: Housemate) => void;
  onOpenWizard: () => void;
  onCloseWizard: () => void;
  onRecordPayment: (settlementId: string) => void;
  onConfirmSettlement: (settlementId: string) => void;
  onSaveSplitBill: (payload: {
    bill: GroupBill;
    payer: Housemate;
    settlementsToCreate: Array<Omit<GroupSettlement, 'id'>>;
  }) => void;
  onShowToast: (msg: string) => void;
}

const AVATAR_CLASSES = [
  'bg-primary text-on-primary',
  'bg-primary-fixed text-on-primary-fixed-variant',
  'bg-tertiary-fixed text-on-tertiary-fixed-variant',
  'bg-surface-container-high text-on-surface',
];

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const GroupsView: React.FC<GroupsViewProps> = ({
  lang,
  selectedMonthKey,
  groups,
  activeGroupId,
  groupBills,
  settlements,
  wizardOpen,
  wizardDraft,
  onSelectGroup,
  onCreateGroup,
  onDeleteGroup,
  onAddMember,
  onOpenWizard,
  onCloseWizard,
  onRecordPayment,
  onConfirmSettlement,
  onSaveSplitBill,
  onShowToast,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [whatsappPreview, setWhatsappPreview] = useState<GroupSettlement | null>(null);

  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupLocation, setGroupLocation] = useState('');
  const [groupPool, setGroupPool] = useState('');
  const [draftMembers, setDraftMembers] = useState<Array<{ name: string; phone: string }>>([
    { name: '', phone: '' },
  ]);

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('');

  // Bug #1 fix: Confirmation dialog state + deleting state
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<SplitGroup | null>(null);
  const [deletingGroupId, setDeletingGroupId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const activeGroup = groups.find((g) => g.id === activeGroupId) ?? groups[0];

  const handleCreateGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const now = Date.now();
    const validMembers = draftMembers
      .filter((m) => m.name.trim())
      .map((m, idx) => ({
        id: `m-${now}-${idx}`,
        name: m.name.trim().slice(0, 60),
        initials: computeInitials(m.name),
        phone: m.phone.trim().slice(0, 30),
        avatarClass: AVATAR_CLASSES[idx % AVATAR_CLASSES.length],
      }));

    if (validMembers.length === 0) {
      validMembers.push({
        id: `m-${now}-0`,
        name: lang === 'bm' ? 'Anda' : 'You',
        initials: 'YOU',
        phone: '',
        avatarClass: AVATAR_CLASSES[0],
      });
    }

    const poolNum = groupPool.trim() ? Math.max(0, Number.parseFloat(groupPool) || 0) : 0;

    const newGroup: SplitGroup = {
      id: `grp-${now}`,
      name: groupName.trim().slice(0, 80),
      location: (groupLocation.trim() || `${validMembers.length} ${lang === 'bm' ? 'ahli' : 'members'}`).slice(0, 80),
      monthlyPool: poolNum,
      members: validMembers,
    };

    onCreateGroup(newGroup);
    setGroupName('');
    setGroupLocation('');
    setGroupPool('');
    setDraftMembers([{ name: '', phone: '' }]);
    setNewGroupOpen(false);
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !memberName.trim()) return;
    const now = Date.now();
    const nextIdx = activeGroup.members.length;
    onAddMember(activeGroup.id, {
      id: `m-${now}`,
      name: memberName.trim().slice(0, 60),
      initials: computeInitials(memberName),
      phone: memberPhone.trim().slice(0, 30),
      avatarClass: AVATAR_CLASSES[nextIdx % AVATAR_CLASSES.length],
    });
    setMemberName('');
    setMemberPhone('');
    setAddMemberOpen(false);
  };

  const handleConfirmDeleteGroup = async () => {
    if (!confirmDeleteTarget) return;
    const target = confirmDeleteTarget;
    setDeletingGroupId(target.id);
    setDeleteError(null);
    try {
      await onDeleteGroup(target.id);
      setConfirmDeleteTarget(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : lang === 'bm'
            ? 'Gagal memadam kumpulan. Sila cuba lagi.'
            : 'Failed to delete group. Please try again.',
      );
    } finally {
      setDeletingGroupId(null);
    }
  };

  if (wizardOpen && activeGroup) {
    return (
      <SplitBillWizard
        lang={lang}
        group={activeGroup}
        initialDraft={wizardDraft}
        onCancel={onCloseWizard}
        onSaveBill={onSaveSplitBill}
      />
    );
  }

  const groupSettlements = activeGroup
    ? settlements.filter((s) => s.groupId === activeGroup.id)
    : [];
  const pendingSettlements = groupSettlements.filter((s) => s.status !== 'settled');
  const settledHistory = groupSettlements.filter((s) => s.status === 'settled');
  const totalOwedInGroup = pendingSettlements.reduce((acc, s) => acc + s.amount, 0);

  const billsInActiveGroup = activeGroup
    ? groupBills.filter((b) => b.groupId === activeGroup.id)
    : [];
  const billsInSelectedMonth = billsInActiveGroup.filter((b) => b.monthKey === selectedMonthKey);

  // Aggregate who owes whom net balances inside active group
  const netBalancesMap = new Map<string, { fromName: string; toName: string; amount: number }>();
  for (const s of pendingSettlements) {
    const key = `${s.fromName}→${s.toName}`;
    const existing = netBalancesMap.get(key);
    if (existing) {
      existing.amount = Math.round((existing.amount + s.amount) * 100) / 100;
    } else {
      netBalancesMap.set(key, { fromName: s.fromName, toName: s.toName, amount: s.amount });
    }
  }
  const netSummaryRows = Array.from(netBalancesMap.values());

  const handleCopy = (settlement: GroupSettlement) => {
    if (!settlement.duitNowPhone) return;
    navigator.clipboard?.writeText(settlement.duitNowPhone);
    setCopiedId(settlement.id);
    onShowToast(
      lang === 'en'
        ? `Copied ${settlement.duitNowPhone} to clipboard!`
        : `Disalin ${settlement.duitNowPhone}!`,
    );
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <>
      {!activeGroup ? (
        <section className="glass-card rounded-2xl p-10 text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center">
            <Users size={28} />
          </div>
          <div className="max-w-md">
            <h1 className="text-[24px] leading-8 font-bold text-on-surface">
              {lang === 'en' ? 'Create Your First Split Group' : 'Cipta Kumpulan Kongsi Bil Pertama'}
            </h1>
            <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
              {lang === 'en'
                ? 'Add your rumah sewa housemates or study squad (only names required) to split bills cleanly.'
                : 'Tambah rakan rumah sewa atau kumpulan belajar (hanya nama diperlukan) untuk bahagi bil dengan mudah.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewGroupOpen(true)}
            className="min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-all inline-flex items-center gap-2 shadow-sm"
          >
            <Plus size={18} />
            <span>{lang === 'en' ? 'New Split Group' : 'Kumpulan Baharu'}</span>
          </button>
        </section>
      ) : (
        <>
          {/* Group Cards Grid (each group card has a visible Trash2 Delete Group button) */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                {lang === 'bm' ? 'Senarai Kumpulan Anda' : 'Your Split Groups'} ({groups.length})
              </h2>
              <button
                type="button"
                onClick={() => setNewGroupOpen(true)}
                className="min-h-[36px] px-3.5 rounded-full bg-surface-container-lowest border border-dashed border-primary/50 text-primary text-xs font-semibold hover:bg-primary-fixed/30 transition-all inline-flex items-center gap-1"
              >
                <Plus size={14} />
                <span>{lang === 'en' ? 'New Group' : 'Kumpulan Baharu'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {groups.map((grp) => {
                const isActive = grp.id === activeGroup.id;
                const grpPending = settlements
                  .filter((s) => s.groupId === grp.id && s.status !== 'settled')
                  .reduce((acc, s) => acc + s.amount, 0);
                return (
                  <div
                    key={grp.id}
                    className={`glass-card rounded-2xl p-4 flex items-start justify-between gap-3 transition-all border ${
                      isActive
                        ? 'border-primary ring-2 ring-primary/20'
                        : 'border-outline-variant/40 hover:border-primary/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectGroup(grp.id)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-on-surface truncate">
                          {grp.name}
                        </span>
                        {isActive && (
                          <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-[10px] font-bold">
                            {lang === 'bm' ? 'Aktif' : 'Active'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-on-surface-variant mt-0.5 truncate">
                        {grp.members.length} {lang === 'bm' ? 'ahli' : 'members'} · {grp.location}
                      </p>
                      <p
                        className={`text-xs font-semibold mt-1.5 tabular-nums ${
                          grpPending > 0 ? 'text-warning' : 'text-success'
                        }`}
                      >
                        {grpPending > 0
                          ? `${formatRM(grpPending)} ${lang === 'bm' ? 'belum selesai' : 'pending'}`
                          : lang === 'bm'
                            ? 'Semua selesai'
                            : 'All settled'}
                      </p>
                    </button>

                    <button
                      type="button"
                      aria-label={`${t(lang, 'delete_group')} ${grp.name}`}
                      title={t(lang, 'delete_group')}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteError(null);
                        setConfirmDeleteTarget(grp);
                      }}
                      className="w-9 h-9 rounded-xl bg-error-container/50 text-danger hover:bg-error-container flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Active Group Detail Header (with visible Delete Group button inside detail page too) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-[28px] leading-9 font-bold text-on-surface tracking-[-0.015em]">
                {activeGroup.name}
              </h1>
              <p className="text-sm text-on-surface-variant mt-1">
                {activeGroup.members.map((m) => m.name).join(', ')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAddMemberOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl glass-card text-on-surface text-xs font-semibold hover:bg-surface-container-lowest transition-all min-h-[42px] whitespace-nowrap"
              >
                <UserPlus size={16} className="text-primary" />
                <span>{lang === 'en' ? 'Add Member' : 'Tambah Ahli'}</span>
              </button>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl glass-card text-primary text-xs font-semibold hover:bg-surface-container-lowest transition-all min-h-[42px] whitespace-nowrap"
              >
                <History size={16} />
                <span>{t(lang, 'settlement_history')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setConfirmDeleteTarget(activeGroup);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-danger/30 bg-error-container/40 text-danger text-xs font-semibold hover:bg-error-container transition-all min-h-[42px] whitespace-nowrap"
              >
                <Trash2 size={15} />
                <span>{t(lang, 'delete_group')}</span>
              </button>
              <button
                type="button"
                onClick={onOpenWizard}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-all min-h-[42px] shadow-sm whitespace-nowrap"
              >
                <Plus size={16} />
                <span>{t(lang, 'add_split_bill')}</span>
              </button>
            </div>
          </div>

          {/* Net Balance Hero Card & Who Owes Whom Summary */}
          <section className="glass-card rounded-2xl p-6 relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                    {t(lang, 'net_balance')}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                      totalOwedInGroup > 0
                        ? 'bg-error-container text-danger'
                        : 'bg-success/15 text-success'
                    }`}
                  >
                    <CheckCircle2 size={14} />
                    <span>
                      {totalOwedInGroup > 0 ? t(lang, 'action_needed') : t(lang, 'all_settled')}
                    </span>
                  </span>
                </div>

                <div
                  className={`text-[32px] lg:text-[38px] leading-[44px] font-bold tabular-nums ${
                    totalOwedInGroup > 0 ? 'text-danger' : 'text-success'
                  }`}
                >
                  {totalOwedInGroup > 0
                    ? formatRM(totalOwedInGroup)
                    : lang === 'en'
                      ? 'RM 0.00 · All Settled'
                      : 'RM 0.00 · Selesai'}
                </div>

                <p className="text-xs text-on-surface-variant">{t(lang, 'next_due_date')}</p>
              </div>

              {netSummaryRows.length > 0 && (
                <div className="bg-surface-container-low/80 rounded-xl p-4 min-w-[240px] border border-outline-variant/30 flex flex-col gap-2">
                  <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                    {lang === 'bm' ? 'Ringkasan Siapa Berhutang' : 'Who Owes Whom Summary'}
                  </span>
                  {netSummaryRows.map((row) => (
                    <div
                      key={`${row.fromName}-${row.toName}`}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="font-semibold text-on-surface truncate">
                        {row.fromName} → {row.toName}
                      </span>
                      <span className="font-bold text-primary tabular-nums shrink-0">
                        {formatRM(row.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Bills List for Selected Month */}
          <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Receipt size={18} className="text-primary" />
                <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                  {lang === 'bm' ? 'Bil Bulan Ini' : 'Bills This Month'} ({formatMonthYearLabel(selectedMonthKey, lang)})
                </h2>
              </div>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {billsInSelectedMonth.length} {lang === 'bm' ? 'bil' : 'bills'} ·{' '}
                {billsInActiveGroup.length} {lang === 'bm' ? 'jumlah' : 'total'}
              </span>
            </div>

            {billsInSelectedMonth.length === 0 ? (
              <p className="text-xs text-on-surface-variant py-3">
                {lang === 'bm'
                  ? `Tiada bil direkodkan untuk ${formatMonthYearLabel(selectedMonthKey, lang)}.`
                  : `No bills recorded for ${formatMonthYearLabel(selectedMonthKey, lang)}.`}
              </p>
            ) : (
              <div className="divide-y divide-outline-variant/25">
                {billsInSelectedMonth.map((b) => (
                  <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">{b.title}</p>
                      <p className="text-xs text-on-surface-variant flex items-center gap-1.5 mt-0.5">
                        <CalendarDays size={13} />
                        <span>
                          {formatShortDate(b.dateKey, lang)} ·{' '}
                          {lang === 'bm' ? 'Dibayar oleh' : 'Paid by'} {b.payerName} · {b.splitMethod}
                        </span>
                      </p>
                    </div>
                    <span className="text-sm font-bold text-on-surface tabular-nums shrink-0">
                      {formatRM(b.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Who Pays Whom Pending Settlements */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] leading-7 font-semibold text-on-surface">
                {t(lang, 'who_pays_whom')}
              </h2>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {pendingSettlements.length} {t(lang, 'pending_settlements')}
              </span>
            </div>

            {pendingSettlements.length === 0 ? (
              <div className="glass-card rounded-2xl p-8 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-success/15 text-success flex items-center justify-center">
                  <CheckCircle2 size={26} />
                </div>
                <h3 className="text-lg font-semibold text-on-surface">
                  {lang === 'en' ? 'Everyone is squared up!' : 'Semua rakan serumah sudah selesai!'}
                </h3>
                <button
                  type="button"
                  onClick={onOpenWizard}
                  className="min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
                >
                  {t(lang, 'add_split_bill')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {pendingSettlements.map((item) => (
                  <article
                    key={item.id}
                    className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                              item.status === 'action_needed'
                                ? 'bg-primary-fixed text-on-primary-fixed'
                                : 'bg-secondary-fixed text-on-secondary-fixed'
                            }`}
                          >
                            {item.fromInitials}
                          </div>
                          <ArrowRight size={16} className="text-outline shrink-0" />
                          <div className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center text-xs font-semibold shrink-0">
                            {item.toInitials}
                          </div>
                          <div className="ml-1 min-w-0">
                            <h3 className="text-base font-semibold text-on-surface truncate">
                              {item.fromName} → {item.toName}
                            </h3>
                            <p className="text-xs text-on-surface-variant truncate">
                              {item.description}
                              {item.dateKey ? ` · ${formatShortDate(item.dateKey, lang)}` : ''}
                            </p>
                          </div>
                        </div>

                        <span className="text-lg font-bold text-on-surface tabular-nums shrink-0">
                          {formatRM(item.amount)}
                        </span>
                      </div>

                      {item.status === 'action_needed' ? (
                        item.duitNowPhone ? (
                          <div className="bg-surface-container-low/90 rounded-xl p-3.5 border border-outline-variant/40 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-lg bg-surface-container-lowest flex items-center justify-center text-primary shadow-sm shrink-0">
                                <QrCode size={18} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[11px] font-semibold text-on-surface-variant">
                                  DuitNow / TNG eWallet
                                </p>
                                <p className="text-sm font-semibold text-on-surface tabular-nums truncate">
                                  {item.duitNowPhone}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-on-surface text-xs font-semibold hover:border-primary hover:text-primary transition-all min-h-[38px] shrink-0"
                            >
                              <Copy size={14} />
                              <span>{copiedId === item.id ? t(lang, 'copied') : t(lang, 'copy')}</span>
                            </button>
                          </div>
                        ) : null
                      ) : (
                        <div className="bg-surface-container-low/90 rounded-xl p-3.5 border border-outline-variant/40 flex items-center gap-2.5">
                          <Hourglass size={16} className="text-warning shrink-0" />
                          <span className="text-xs text-on-surface-variant">
                            {lang === 'en'
                              ? `Awaiting ${item.toName}'s confirmation`
                              : `Menunggu pengesahan ${item.toName}`}
                          </span>
                        </div>
                      )}
                    </div>

                    {item.status === 'action_needed' ? (
                      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => onRecordPayment(item.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-all min-h-[42px] shadow-sm whitespace-nowrap"
                        >
                          <CheckCircle2 size={16} />
                          <span>{t(lang, 'record_payment')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setWhatsappPreview(item)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container-lowest border border-primary text-primary text-xs font-semibold hover:bg-primary-fixed/40 transition-all min-h-[42px] whitespace-nowrap"
                        >
                          <MessageSquare size={16} />
                          <span>{t(lang, 'whatsapp_reminder')}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-xs font-semibold">
                          {t(lang, 'pending_confirmation')}
                        </span>
                        <button
                          type="button"
                          onClick={() => onConfirmSettlement(item.id)}
                          className="px-3 py-1.5 rounded-lg bg-success/15 text-success text-xs font-semibold hover:bg-success/25 transition-colors"
                        >
                          {t(lang, 'mark_confirmed')}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Confirm Delete Group Dialog */}
      {confirmDeleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingGroupId) setConfirmDeleteTarget(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-error-container text-danger flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-on-surface">
                  {t(lang, 'delete_group')} · {confirmDeleteTarget.name}
                </h3>
              </div>
            </div>

            <p className="text-xs text-on-surface-variant leading-relaxed">
              {t(lang, 'delete_group_confirm')}
            </p>

            {deleteError && (
              <p className="text-xs font-semibold text-danger bg-error-container/50 rounded-lg px-3 py-2">
                {deleteError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={Boolean(deletingGroupId)}
                onClick={() => setConfirmDeleteTarget(null)}
                className="min-h-[40px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container"
              >
                {lang === 'bm' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={Boolean(deletingGroupId)}
                onClick={handleConfirmDeleteGroup}
                className="min-h-[40px] px-4 rounded-xl bg-danger text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                <Trash2 size={14} />
                <span>
                  {deletingGroupId
                    ? lang === 'bm'
                      ? 'Memadam...'
                      : 'Deleting...'
                    : t(lang, 'delete_group')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New Group Modal */}
      {newGroupOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNewGroupOpen(false);
          }}
        >
          <form
            onSubmit={handleCreateGroupSubmit}
            className="w-full max-w-lg glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'en' ? 'Create Split Group' : 'Cipta Kumpulan Kongsi'}
              </h3>
              <button
                type="button"
                onClick={() => setNewGroupOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'en' ? 'Group Name' : 'Nama Kumpulan'}
                </label>
                <input
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. Seksyen 7 House"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'en' ? 'Campus / Location' : 'Lokasi / Kampus'}
                </label>
                <input
                  type="text"
                  value={groupLocation}
                  onChange={(e) => setGroupLocation(e.target.value)}
                  placeholder="e.g. Shah Alam"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'en' ? 'Monthly Pool Target (RM, optional)' : 'Sasaran Dana Bulanan (RM, pilihan)'}
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs font-bold text-on-surface-variant">RM</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={groupPool}
                  onChange={(e) => setGroupPool(sanitizeDecimalDraft(e.target.value))}
                  className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {lang === 'en' ? 'Members (phone optional)' : 'Ahli Kumpulan (telefon pilihan)'}
                </span>
                <button
                  type="button"
                  onClick={() => setDraftMembers((prev) => [...prev, { name: '', phone: '' }])}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  + {lang === 'en' ? 'Add Person' : 'Tambah Orang'}
                </button>
              </div>
              <div className="space-y-2">
                {draftMembers.map((m, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={m.name}
                      onChange={(e) =>
                        setDraftMembers((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                        )
                      }
                      placeholder={lang === 'en' ? 'Name (e.g. Aiman)' : 'Nama (cth. Aiman)'}
                      className="flex-1 min-h-[40px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs"
                    />
                    <input
                      type="text"
                      value={m.phone}
                      onChange={(e) =>
                        setDraftMembers((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, phone: e.target.value } : item)),
                        )
                      }
                      placeholder={lang === 'bm' ? 'Telefon (pilihan)' : 'Phone (optional)'}
                      className="w-36 min-h-[40px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Create Group' : 'Cipta Kumpulan'}
            </button>
          </form>
        </div>
      )}

      {/* Add Member Modal (only name required) */}
      {addMemberOpen && activeGroup && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddMemberOpen(false);
          }}
        >
          <form
            onSubmit={handleAddMemberSubmit}
            className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'en' ? `Add Member · ${activeGroup.name}` : `Tambah Ahli · ${activeGroup.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setAddMemberOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder={lang === 'en' ? 'Member name' : 'Nama ahli'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
            />
            <input
              type="text"
              value={memberPhone}
              onChange={(e) => setMemberPhone(e.target.value)}
              placeholder={
                lang === 'en' ? 'DuitNow phone (optional)' : 'No. telefon DuitNow (pilihan)'
              }
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm tabular-nums"
            />
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Add Member' : 'Tambah Ahli'}
            </button>
          </form>
        </div>
      )}

      {/* Settlement History Modal */}
      {historyModalOpen && activeGroup && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHistoryModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[20px] font-bold text-on-surface">
                {t(lang, 'settlement_history')}
              </h3>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>
            {settledHistory.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-6 text-center">
                {lang === 'en'
                  ? 'No completed settlements yet. Mark a payment received to see it here.'
                  : 'Tiada bayaran selesai lagi. Sahkan bayaran diterima untuk melihatnya di sini.'}
              </p>
            ) : (
              <div className="divide-y divide-outline-variant/30 max-h-80 overflow-y-auto">
                {settledHistory.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-on-surface">
                        {item.fromName} → {item.toName}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {item.description} · {item.updatedLabel ?? 'Settled'}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-success tabular-nums">
                      {formatRM(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* WhatsApp Reminder Preview Modal */}
      {whatsappPreview && activeGroup && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setWhatsappPreview(null);
          }}
        >
          <div className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">{t(lang, 'whatsapp_reminder')}</h3>
              <button
                type="button"
                onClick={() => setWhatsappPreview(null)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface leading-relaxed">
              {lang === 'en'
                ? `Hey ${whatsappPreview.toName}! Checking in on our ${whatsappPreview.description} split (${formatRM(whatsappPreview.amount)}) for ${activeGroup.name}.`
                : `Hai ${whatsappPreview.toName}! Kemaskini bayaran kongsi ${whatsappPreview.description} (${formatRM(whatsappPreview.amount)}) untuk ${activeGroup.name}.`}
            </div>
            <button
              type="button"
              onClick={() => {
                const msg =
                  lang === 'en'
                    ? `Hey ${whatsappPreview.toName}! Checking in on our ${whatsappPreview.description} split (${formatRM(whatsappPreview.amount)}) for ${activeGroup.name}.`
                    : `Hai ${whatsappPreview.toName}! Kemaskini bayaran kongsi ${whatsappPreview.description} (${formatRM(whatsappPreview.amount)}) untuk ${activeGroup.name}.`;
                navigator.clipboard?.writeText(msg);
                onShowToast(
                  lang === 'en'
                    ? 'WhatsApp message copied! Ready to paste.'
                    : 'Mesej WhatsApp disalin! Sedia ditampal.',
                );
                setWhatsappPreview(null);
              }}
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container flex items-center justify-center gap-2"
            >
              <Copy size={16} />
              <span>
                {lang === 'en' ? 'Copy WhatsApp Message' : 'Salin Mesej WhatsApp'}
              </span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
````

### FILE: src/components/InsightsView.tsx

````tsx
import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bot,
  Calendar,
  PieChart as PieChartIcon,
  RefreshCw,
  ScanLine,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  formatMonthYearLabel,
  formatRM,
  getDaysInMonth,
  getShortMonthFromKey,
  normalizeCategoryName,
  parseMonthKey,
} from '../store';
import type { AiInsightTip, CategoryBudget, Expense, Language } from '../types';

interface InsightsViewProps {
  lang: Language;
  selectedMonthKey: string;
  totalIncome: number;
  totalSpent: number;
  dailySafeToSpend: number;
  categories: CategoryBudget[];
  categoryTotals: Record<string, number>;
  expenses: Expense[];
  aiTips: AiInsightTip[];
  onRefreshAiTips: () => Promise<void>;
  onOpenAiChat: () => void;
  onOpenReceiptScanner: () => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  lang,
  selectedMonthKey,
  totalIncome,
  totalSpent,
  dailySafeToSpend,
  categories,
  categoryTotals,
  expenses,
  aiTips,
  onRefreshAiTips,
  onOpenAiChat,
  onOpenReceiptScanner,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const { year, month } = parseMonthKey(selectedMonthKey);
  const daysInMonth = getDaysInMonth(year, month);
  const monthLabel = formatMonthYearLabel(selectedMonthKey, lang);

  // 1. Category Donut Data
  const circumference = 2 * Math.PI * 46;
  const safeTotal = totalSpent > 0 ? totalSpent : 1;

  const donutSegments = useMemo(() => {
    let cumulativeOffset = 0;
    return categories
      .map((cat) => {
        const val = categoryTotals[cat.name] ?? 0;
        const pct = totalSpent > 0 ? Math.round((val / safeTotal) * 100) : 0;
        const length = totalSpent > 0 ? (val / safeTotal) * circumference : 0;
        const seg = {
          id: cat.id,
          name: cat.name,
          nameBm: cat.nameBm,
          color: cat.color || '#00685f',
          value: val,
          pct,
          dashArray: `${length.toFixed(2)} ${circumference.toFixed(2)}`,
          dashOffset: -cumulativeOffset,
        };
        cumulativeOffset += length;
        return seg;
      })
      .filter((s) => s.value > 0 || totalSpent === 0)
      .slice(0, 8);
  }, [categories, categoryTotals, totalSpent, safeTotal, circumference]);

  // 2. Daily Spending Line Chart Data (Days 1..daysInMonth for selectedMonthKey)
  const dailySeries = useMemo(() => {
    const totals = Array.from({ length: daysInMonth }, () => 0);
    for (const e of expenses) {
      if (e.monthKey !== selectedMonthKey) continue;
      const dayNum = Number(e.dateKey.slice(8, 10));
      if (dayNum >= 1 && dayNum <= daysInMonth) {
        totals[dayNum - 1] += e.amount;
      }
    }
    return totals.map((amount, idx) => ({ day: idx + 1, amount }));
  }, [expenses, selectedMonthKey, daysInMonth]);

  const maxDaily = Math.max(...dailySeries.map((d) => d.amount), 20);
  const svgW = 540;
  const svgH = 150;
  const padX = 16;
  const padY = 14;
  const linePoints = dailySeries
    .map((d, idx) => {
      const x =
        padX + (idx / Math.max(1, dailySeries.length - 1)) * (svgW - padX * 2);
      const y = svgH - padY - (d.amount / maxDaily) * (svgH - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  // 3. Yearly Jan–Dec Bar Chart for selected year
  const yearlyBars = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const mKey = `${year}-${String(idx + 1).padStart(2, '0')}`;
      const amount = expenses
        .filter((e) => e.monthKey === mKey)
        .reduce((acc, e) => acc + e.amount, 0);
      return {
        monthKey: mKey,
        label: getShortMonthFromKey(mKey, lang),
        amount: Math.round(amount * 100) / 100,
      };
    });
  }, [expenses, year, lang]);

  const maxYearly = Math.max(...yearlyBars.map((b) => b.amount), 50);

  // 4. Instant Local Insights (works offline & instantaneously)
  const localInsights = useMemo(() => {
    const insights: Array<{ title: string; body: string; tone: 'good' | 'warn' | 'info' }> = [];
    if (totalSpent <= 0) {
      insights.push({
        title: lang === 'bm' ? 'Belum ada perbelanjaan' : 'No spending yet this month',
        body:
          lang === 'bm'
            ? `Rekod perbelanjaan pertama anda untuk melihat pecahan kategori dalam ${monthLabel}.`
            : `Log your first expense to unlock category breakdown insights for ${monthLabel}.`,
        tone: 'info',
      });
      return insights;
    }

    const sortedCats = Object.entries(categoryTotals)
      .filter(([, amt]) => amt > 0)
      .sort((a, b) => b[1] - a[1]);

    if (sortedCats.length > 0) {
      const [topCatName, topAmt] = sortedCats[0];
      const topPct = Math.round((topAmt / totalSpent) * 100);
      const matched = categories.find((c) => c.name === normalizeCategoryName(topCatName));
      const catLabel = translateCategory(lang, topCatName, matched?.nameBm);
      insights.push({
        title:
          lang === 'bm'
            ? `Awak belanja ${topPct}% untuk ${catLabel} bulan ni`
            : `You spent ${topPct}% on ${catLabel} this month`,
        body:
          lang === 'bm'
            ? `Jumlah ${formatRM(topAmt)} dibelanjakan dalam kategori tertinggi anda.`
            : `${formatRM(topAmt)} total went to your highest spending category.`,
        tone: topPct >= 50 ? 'warn' : 'info',
      });
    }

    if (totalIncome > 0) {
      const ratio = Math.round((totalSpent / totalIncome) * 100);
      insights.push({
        title:
          lang === 'bm'
            ? `${ratio}% daripada pendapatan bulanan digunakan`
            : `${ratio}% of monthly income used`,
        body:
          lang === 'bm'
            ? `Had harian selamat anda sekarang ialah ${formatRM(dailySafeToSpend)}/hari.`
            : `Your current daily safe-to-spend pace is ${formatRM(dailySafeToSpend)}/day.`,
        tone: ratio >= 85 ? 'warn' : 'good',
      });
    }

    return insights;
  }, [totalSpent, categoryTotals, categories, lang, monthLabel, totalIncome, dailySafeToSpend]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setAiError(null);
    try {
      await onRefreshAiTips();
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to refresh AI insights.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <>
      {/* Page Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] leading-9 font-bold text-on-surface tracking-tight">
            {t(lang, 'insights_ai')}
          </h1>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary-fixed/60 text-on-primary-fixed-variant text-xs font-semibold">
            <Calendar size={14} />
            <span>{monthLabel}</span>
          </span>
        </div>
        <p className="text-sm text-on-surface-variant">{t(lang, 'insights_subtitle')}</p>
      </section>

      {/* Instant Smart Insights */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {localInsights.map((ins, i) => (
          <div
            key={i}
            className="glass-card rounded-2xl p-4 flex items-start gap-3 border border-outline-variant/30"
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                ins.tone === 'warn'
                  ? 'bg-secondary-fixed text-warning'
                  : ins.tone === 'good'
                    ? 'bg-success/15 text-success'
                    : 'bg-primary-fixed/60 text-primary'
              }`}
            >
              <Sparkles size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-on-surface">{ins.title}</h2>
              <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">{ins.body}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Top 2-Column Grid: Category Donut + Daily Line Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown Donut Chart */}
        <article className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                {t(lang, 'cat_breakdown')}
              </h2>
              <p className="text-xs text-on-surface-variant">{monthLabel}</p>
            </div>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary">
              <PieChartIcon size={18} />
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
              <svg
                aria-label="Category Breakdown Donut Chart"
                className="w-full h-full -rotate-90"
                role="img"
                viewBox="0 0 120 120"
              >
                <circle
                  cx="60"
                  cy="60"
                  fill="none"
                  r="46"
                  stroke="rgba(188,201,198,0.28)"
                  strokeWidth="14"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.id}
                    cx="60"
                    cy="60"
                    fill="none"
                    r="46"
                    stroke={seg.color}
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    strokeLinecap="butt"
                    strokeWidth="14"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <span className="text-[11px] font-medium text-on-surface-variant">
                  {t(lang, 'total_spent')}
                </span>
                <span className="text-[18px] leading-6 font-bold text-on-surface tabular-nums">
                  {formatRM(totalSpent)}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full flex flex-col gap-2 max-h-52 overflow-y-auto">
              {donutSegments.map((seg) => (
                <div
                  key={seg.id}
                  className="flex items-center justify-between p-2 rounded-xl bg-surface-container-lowest/60"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="text-xs font-medium text-on-surface truncate">
                      {translateCategory(lang, seg.name, seg.nameBm)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      {formatRM(seg.value)}
                    </span>
                    <span className="text-xs font-bold text-on-surface tabular-nums w-9 text-right">
                      {seg.pct}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </article>

        {/* Daily Spending Line Chart */}
        <article className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                {lang === 'bm' ? 'Corak Perbelanjaan Harian' : 'Daily Spending Trend'}
              </h2>
              <p className="text-xs text-on-surface-variant">
                {monthLabel} ({daysInMonth} {lang === 'bm' ? 'hari' : 'days'})
              </p>
            </div>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary">
              <TrendingUp size={18} />
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-44" role="img" aria-label="Daily spending chart">
              <line
                x1={padX}
                y1={svgH - padY}
                x2={svgW - padX}
                y2={svgH - padY}
                stroke="currentColor"
                strokeOpacity="0.15"
                strokeWidth="1"
              />
              <polyline
                fill="none"
                stroke="#008378"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={linePoints}
              />
              {dailySeries.map((d, idx) => {
                if (d.amount <= 0) return null;
                const x =
                  padX + (idx / Math.max(1, dailySeries.length - 1)) * (svgW - padX * 2);
                const y = svgH - padY - (d.amount / maxDaily) * (svgH - padY * 2);
                return (
                  <circle key={d.day} cx={x} cy={y} r="3.5" fill="#00685f">
                    <title>{`Day ${d.day}: ${formatRM(d.amount)}`}</title>
                  </circle>
                );
              })}
            </svg>
          </div>
          <div className="flex items-center justify-between text-[11px] text-on-surface-variant tabular-nums">
            <span>1</span>
            <span>{Math.round(daysInMonth / 2)}</span>
            <span>{daysInMonth}</span>
          </div>
        </article>
      </section>

      {/* Yearly Jan–Dec Bar Chart */}
      <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
              {lang === 'bm' ? `Ringkasan Tahunan (${year})` : `Yearly Spending (${year})`}
            </h2>
            <p className="text-xs text-on-surface-variant">
              {lang === 'bm' ? 'Januari hingga Disember' : 'January to December comparison'}
            </p>
          </div>
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary">
            <BarChart3 size={18} />
          </span>
        </div>

        <div className="flex items-end justify-between gap-1.5 sm:gap-2 h-44 pt-4">
          {yearlyBars.map((bar) => {
            const isSelected = bar.monthKey === selectedMonthKey;
            const heightPct =
              bar.amount > 0 ? Math.max(10, Math.min(95, Math.round((bar.amount / maxYearly) * 90))) : 4;
            return (
              <div
                key={bar.monthKey}
                className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
              >
                <span className="text-[10px] tabular-nums text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  {bar.amount > 0 ? `RM${Math.round(bar.amount)}` : ''}
                </span>
                <div
                  className={`w-full max-w-[34px] rounded-t-lg transition-all ${
                    isSelected
                      ? 'bg-primary shadow-sm'
                      : bar.amount > 0
                        ? 'bg-primary-fixed-dim/70 group-hover:bg-primary/80'
                        : 'bg-surface-container-high/50'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
                <span
                  className={`text-[11px] ${
                    isSelected ? 'text-primary font-bold' : 'text-on-surface-variant font-medium'
                  }`}
                >
                  {bar.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* AI Coaching + Receipt Scanner */}
      <section className="glass-card rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                {t(lang, 'ai_insights_title')}
              </h2>
              <p className="text-xs text-on-surface-variant">{t(lang, 'ai_insights_sub')}</p>
            </div>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefresh}
            className="min-h-[38px] px-4 rounded-full bg-surface-container-lowest border border-outline-variant/60 text-xs font-semibold text-primary hover:bg-surface-container disabled:opacity-60 inline-flex items-center gap-1.5"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>
              {refreshing ? (lang === 'en' ? 'Analyzing...' : 'Menganalisis...') : t(lang, 'refresh_ai')}
            </span>
          </button>
        </div>

        {aiError && (
          <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-medium">
            {aiError}
          </div>
        )}

        {aiTips.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {aiTips.map((tip, idx) => (
              <div
                key={`${tip.title}-${idx}`}
                className="rounded-xl bg-surface-container-lowest/75 p-4 flex flex-col gap-2 border border-outline-variant/30"
              >
                <span
                  className={`self-start text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    tip.badgeTone === 'warning'
                      ? 'text-warning bg-secondary-fixed/50'
                      : 'text-success bg-surface-container-low'
                  }`}
                >
                  {tip.badge}
                </span>
                <h3 className="text-sm font-semibold text-on-surface">{tip.title}</h3>
                <p className="text-xs leading-relaxed text-on-surface-variant">{tip.description}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onOpenAiChat}
            className="min-h-[42px] px-5 rounded-xl bg-primary text-on-primary text-xs font-semibold flex items-center gap-2 shadow-sm hover:bg-primary-container"
          >
            <Bot size={16} />
            <span>{t(lang, 'ask_ai_assistant')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenReceiptScanner}
            className="min-h-[42px] px-5 rounded-xl bg-surface-container-lowest border border-primary text-primary text-xs font-semibold flex items-center gap-2 hover:bg-primary-fixed/25"
          >
            <ScanLine size={16} />
            <span>{t(lang, 'scan_receipt')}</span>
          </button>
        </div>
      </section>
    </>
  );
};
````

### FILE: src/components/OnboardingModal.tsx

````tsx
import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { sanitizeDecimalDraft, validateAmountInput } from '../store';
import type { IncomeSourceType, Language } from '../types';

interface OnboardingModalProps {
  lang: Language;
  isOpen: boolean;
  initialName: string;
  onSkip: () => Promise<void>;
  onComplete: (payload: {
    name: string;
    monthlyAllowance: number;
    sources: IncomeSourceType[];
  }) => Promise<void>;
}

const SOURCE_OPTIONS: Array<{ id: IncomeSourceType; en: string; bm: string }> = [
  { id: 'ptptn', en: 'PTPTN', bm: 'PTPTN' },
  { id: 'jpa', en: 'JPA Scholarship', bm: 'Biasiswa JPA' },
  { id: 'mara', en: 'MARA', bm: 'MARA' },
  { id: 'allowance', en: 'Family Allowance', bm: 'Elaun Keluarga' },
  { id: 'part_time', en: 'Part-time Work', bm: 'Kerja Sambilan' },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  lang,
  isOpen,
  initialName,
  onSkip,
  onComplete,
}) => {
  const [name, setName] = useState(initialName === 'Siswa User' ? '' : initialName);
  const [allowance, setAllowance] = useState('');
  const [selectedSources, setSelectedSources] = useState<IncomeSourceType[]>(['allowance']);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const amountRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(initialName === 'Siswa User' ? '' : initialName);
    setAllowance('');
    setSelectedSources(['allowance']);
    setError(null);
    const timer = window.setTimeout(() => amountRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, initialName]);

  if (!isOpen) return null;

  const toggleSource = (id: IncomeSourceType) => {
    setSelectedSources((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = name.trim();
    if (!cleanName) {
      setError(lang === 'bm' ? 'Sila masukkan nama anda.' : 'Please enter your name.');
      return;
    }
    const check = validateAmountInput(allowance, lang);
    if (!check.valid) {
      setError(check.error || null);
      amountRef.current?.focus();
      return;
    }
    setSaving(true);
    try {
      await onComplete({
        name: cleanName,
        monthlyAllowance: check.value,
        sources: selectedSources,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save setup.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-5 shadow-2xl my-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
              <Sparkles size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-on-surface">
                {lang === 'bm' ? 'Selamat Datang ke SiswaBajet!' : 'Welcome to SiswaBajet!'}
              </h2>
              <p className="text-xs text-on-surface-variant">
                {lang === 'bm'
                  ? 'Tetapkan elaun bulanan anda dalam 15 saat.'
                  : 'Set your monthly allowance in 15 seconds.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onSkip()}
            title={lang === 'bm' ? 'Langkau buat masa ini' : 'Skip for now'}
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="onboard-name" className="text-xs font-semibold text-on-surface-variant">
            {lang === 'bm' ? 'Nama Anda' : 'Your Name'}
          </label>
          <input
            id="onboard-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={lang === 'bm' ? 'cth. Aiman Hakim' : 'e.g. Aiman Hakim'}
            className="w-full min-h-[44px] px-4 rounded-xl bg-surface-container-low border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="onboard-allowance" className="text-xs font-semibold text-on-surface-variant">
            {lang === 'bm' ? 'Elaun / Bajet Bulanan (RM)' : 'Monthly Allowance / Budget (RM)'}
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-4 text-sm font-bold text-on-surface-variant select-none">
              RM
            </span>
            <input
              ref={amountRef}
              id="onboard-allowance"
              type="text"
              inputMode="decimal"
              value={allowance}
              onChange={(e) => {
                setError(null);
                setAllowance(sanitizeDecimalDraft(e.target.value));
              }}
              placeholder="0.00"
              className="w-full min-h-[46px] pl-12 pr-4 rounded-xl bg-surface-container-low border border-outline-variant text-lg font-bold tabular-nums text-on-surface placeholder:text-outline/50 focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-on-surface-variant">
            {lang === 'bm' ? 'Sumber Elaun / Pendapatan' : 'Allowance / Income Sources'}
          </span>
          <div className="flex flex-wrap gap-2">
            {SOURCE_OPTIONS.map((opt) => {
              const active = selectedSources.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleSource(opt.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {lang === 'bm' ? opt.bm : opt.en}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-semibold text-danger">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSkip()}
            className="min-h-[42px] px-4 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container"
          >
            {lang === 'bm' ? 'Nanti dulu' : 'Skip for now'}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
          >
            <CheckCircle2 size={16} />
            <span>
              {saving
                ? lang === 'bm'
                  ? 'Menyimpan...'
                  : 'Saving...'
                : lang === 'bm'
                  ? 'Mulakan SiswaBajet'
                  : 'Start Using SiswaBajet'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
````

### FILE: src/components/PwaHelpers.tsx

````tsx
import React, { useEffect, useState } from 'react';
import { Download, Share, Smartphone, Wifi, WifiOff, X } from 'lucide-react';
import type { Language } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });

  const isIOS =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as unknown as { MSStream?: unknown }).MSStream;

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const promptInstall = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }
    return outcome === 'accepted';
  };

  return {
    canPromptNatively: !!deferredPrompt,
    isIOS,
    isInstalled,
    promptInstall,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [justReconnected, setJustReconnected] = useState(false);

  useEffect(() => {
    const goOnline = () => {
      setIsOnline(true);
      setJustReconnected(true);
      window.setTimeout(() => setJustReconnected(false), 3200);
    };
    const goOffline = () => {
      setIsOnline(false);
      setJustReconnected(false);
    };

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return { isOnline, justReconnected };
}

export const OfflineIndicator: React.FC<{ lang: Language }> = ({ lang }) => {
  const { isOnline, justReconnected } = useOnlineStatus();

  if (isOnline && !justReconnected) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all whitespace-nowrap ${
        !isOnline
          ? 'bg-warning/20 text-warning border border-warning/30'
          : 'bg-success/15 text-success border border-success/30'
      }`}
    >
      {!isOnline ? (
        <>
          <WifiOff size={14} />
          <span>{lang === 'bm' ? 'Mod luar talian' : 'Offline mode'}</span>
        </>
      ) : (
        <>
          <Wifi size={14} />
          <span>{lang === 'bm' ? 'Disegerak semula' : 'Back online & synced'}</span>
        </>
      )}
    </div>
  );
};

export const PWAInstallButton: React.FC<{ lang: Language; compact?: boolean }> = ({
  lang,
  compact = false,
}) => {
  const { canPromptNatively, isIOS, isInstalled, promptInstall } = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (canPromptNatively) {
      await promptInstall();
    } else {
      setShowInstructions(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={lang === 'bm' ? 'Pasang Aplikasi SiswaBajet' : 'Install SiswaBajet App'}
        className={`min-h-[38px] rounded-full glass-card text-primary hover:bg-surface-container/60 active:scale-95 transition-all inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5' : 'px-3.5'
        }`}
      >
        <Download size={15} />
        {!compact && <span>{lang === 'bm' ? 'Pasang App' : 'Install App'}</span>}
      </button>

      {showInstructions && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowInstructions(false);
          }}
        >
          <div className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center">
                  <Smartphone size={20} />
                </div>
                <h3 className="text-base font-bold text-on-surface">
                  {lang === 'bm' ? 'Pasang SiswaBajet' : 'Install SiswaBajet'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant"
              >
                <X size={18} />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-xs text-on-surface-variant space-y-2.5 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-primary">1.</span>
                  <span>
                    {lang === 'bm'
                      ? 'Tekan ikon Kongsi (Share) di bahagian bawah Safari.'
                      : 'Tap the Share button at the bottom of Safari.'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-primary">2.</span>
                  <span className="inline-flex items-center gap-1 flex-wrap">
                    {lang === 'bm'
                      ? 'Pilih "Add to Home Screen" / "Tambah ke Skrin Utama".'
                      : 'Scroll down and select "Add to Home Screen".'}
                    <Share size={13} className="text-primary inline" />
                  </span>
                </li>
              </ol>
            ) : (
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {lang === 'bm'
                  ? 'Buka menu pelayar anda (⋮) dan pilih "Install App" atau "Add to Home Screen" untuk menggunakan SiswaBajet seperti aplikasi mudah alih.'
                  : 'Open your browser menu (⋮ or address bar install icon) and select "Install App" or "Add to Home Screen" to use SiswaBajet offline anytime.'}
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="min-h-[42px] rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Faham' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
````

### FILE: src/components/QuickAddModal.tsx

````tsx
import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Delete, PlusCircle, X } from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  dateKeyToMs,
  formatShortDate,
  getMalaysiaDateParts,
  normalizeCategoryName,
  normalizePaymentMethod,
  PAYMENT_METHODS,
  sanitizeDecimalDraft,
  validateAmountInput,
} from '../store';
import type {
  CategoryBudget,
  Expense,
  ExpenseCategory,
  Language,
  PaymentMethod,
} from '../types';
import { CategoryIcon } from './CategoryIcon';

interface QuickAddModalProps {
  lang: Language;
  isOpen: boolean;
  categories: CategoryBudget[];
  editingExpense?: Expense | null;
  defaultDateKey?: string;
  onClose: () => void;
  onSave: (
    payload: {
      amount: number;
      category: ExpenseCategory;
      paymentMethod: PaymentMethod;
      description: string;
      dateKey: string;
      dateMs: number;
      monthKey: string;
      dateLabel: string;
      isOneOff: boolean;
    },
    editingId?: string,
  ) => void;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'backspace'] as const;

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  lang,
  isOpen,
  categories,
  editingExpense,
  defaultDateKey,
  onClose,
  onSave,
}) => {
  const todayParts = getMalaysiaDateParts();
  const initialDate = defaultDateKey || todayParts.dateKey;
  const defaultCat = categories[0]?.name || 'Makan';

  const [rawAmount, setRawAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>(defaultCat);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('DuitNow');
  const [description, setDescription] = useState('');
  const [dateKey, setDateKey] = useState(initialDate);
  const [isOneOff, setIsOneOff] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const amountInputRef = useRef<HTMLInputElement | null>(null);

  // Reset ALL fields every single time the modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      setRawAmount(editingExpense.amount.toFixed(2));
      setCategory(normalizeCategoryName(editingExpense.category));
      setPaymentMethod(normalizePaymentMethod(editingExpense.paymentMethod));
      setDescription(editingExpense.description);
      setDateKey(editingExpense.dateKey || getMalaysiaDateParts().dateKey);
      setIsOneOff(editingExpense.isOneOff);
    } else {
      setRawAmount('');
      setCategory(categories[0]?.name || 'Makan');
      setPaymentMethod('DuitNow');
      setDescription('');
      setDateKey(defaultDateKey || getMalaysiaDateParts().dateKey);
      setIsOneOff(false);
    }
    setErrorMsg(null);

    const timer = window.setTimeout(() => {
      amountInputRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [isOpen, editingExpense, defaultDateKey, categories]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleKeypad = (key: string) => {
    setErrorMsg(null);
    if (key === 'backspace') {
      setRawAmount((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '.') {
      setRawAmount((prev) => {
        if (prev.includes('.')) return prev;
        return prev ? `${prev}.` : '0.';
      });
      return;
    }
    setRawAmount((prev) => {
      if (prev === '0') return key;
      const parts = prev.split('.');
      if (parts.length === 2 && parts[1].length >= 2) return prev;
      if (prev.length >= 9) return prev;
      return prev + key;
    });
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const check = validateAmountInput(rawAmount, lang);
    if (!check.valid) {
      setErrorMsg(check.error || null);
      amountInputRef.current?.focus();
      return;
    }
    const cleanDateKey = /^\d{4}-\d{2}-\d{2}$/.test(dateKey)
      ? dateKey
      : getMalaysiaDateParts().dateKey;
    const matchedCat = categories.find((c) => c.name === category);
    const fallbackNote = matchedCat
      ? translateCategory(lang, matchedCat.name, matchedCat.nameBm)
      : translateCategory(lang, category);

    onSave(
      {
        amount: check.value,
        category,
        paymentMethod,
        description: description.trim() || fallbackNote,
        dateKey: cleanDateKey,
        dateMs: dateKeyToMs(cleanDateKey),
        monthKey: cleanDateKey.slice(0, 7),
        dateLabel: formatShortDate(cleanDateKey, lang),
        isOneOff,
      },
      editingExpense?.id,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-modal-title"
        className="w-full max-w-lg bg-surface-container-lowest/95 backdrop-blur-xl rounded-2xl border border-outline-variant/40 shadow-2xl p-6 flex flex-col gap-4 my-auto"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed/60 flex items-center justify-center text-primary">
              <PlusCircle size={22} />
            </div>
            <h2 id="quick-add-modal-title" className="text-[20px] leading-7 font-bold text-on-surface">
              {editingExpense
                ? lang === 'bm'
                  ? 'Sunting Perbelanjaan'
                  : 'Edit Expense'
                : t(lang, 'quick_add')}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface-variant flex items-center justify-center transition-all"
          >
            <X size={18} />
          </button>
        </div>

        {/* Amount Input with RM prefix, empty placeholder="0.00", inputMode="decimal", auto-focused */}
        <div className="bg-surface-container-low/80 rounded-2xl py-3.5 px-5 border border-outline-variant/40 flex flex-col items-center justify-center">
          <label htmlFor="quick-add-amount" className="text-xs font-semibold text-on-surface-variant mb-1">
            {t(lang, 'amount')} (RM)
          </label>
          <div className="flex items-baseline justify-center gap-1.5 w-full">
            <span className="text-2xl font-bold text-on-surface-variant select-none">RM</span>
            <input
              ref={amountInputRef}
              id="quick-add-amount"
              type="text"
              inputMode="decimal"
              autoFocus
              value={rawAmount}
              onChange={(e) => {
                setErrorMsg(null);
                setRawAmount(sanitizeDecimalDraft(e.target.value));
              }}
              placeholder="0.00"
              className="w-44 text-center text-[36px] leading-[44px] font-bold text-on-surface placeholder:text-outline/50 bg-transparent outline-none tabular-nums"
            />
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-semibold text-danger text-center">
            {errorMsg}
          </p>
        )}

        {/* Category Chips */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface-variant">
            {t(lang, 'category')}
          </span>
          <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto py-0.5">
            {categories.map((cat) => {
              const active = category === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.name)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'bg-surface-container-lowest border border-outline-variant/60 text-on-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  <CategoryIcon icon={cat.icon} size={15} />
                  <span>{translateCategory(lang, cat.name, cat.nameBm)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Payment Method Chips */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface-variant">
            {t(lang, 'payment_method')}
          </span>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((pm) => {
              const active = paymentMethod === pm;
              return (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPaymentMethod(pm)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 whitespace-nowrap ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'bg-surface-container-lowest border border-outline-variant/60 text-on-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  {pm}
                </button>
              );
            })}
          </div>
        </div>

        {/* Date & Note */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="expense-date" className="text-xs font-semibold text-on-surface-variant">
              {t(lang, 'date')}
            </label>
            <input
              id="expense-date"
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="expense-description" className="text-xs font-semibold text-on-surface-variant">
              {t(lang, 'description')}
            </label>
            <input
              id="expense-description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={lang === 'en' ? 'e.g. Nasi lemak kafe' : 'cth. Nasi lemak kafe'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-sm focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        {/* One-off Toggle */}
        <div className="flex items-center justify-between gap-4 py-0.5">
          <button
            type="button"
            onClick={() => setIsOneOff((v) => !v)}
            className="text-xs sm:text-sm text-on-surface text-left cursor-pointer select-none"
          >
            {t(lang, 'one_off_label')}
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={isOneOff}
            onClick={() => setIsOneOff((v) => !v)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
              isOneOff ? 'bg-primary' : 'bg-outline-variant'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-surface-container-lowest shadow-sm transition duration-200 ${
                isOneOff ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Compact Touch Keypad */}
        <div className="grid grid-cols-3 gap-1.5">
          {KEYPAD_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-label={key === 'backspace' ? 'Backspace' : key}
              onClick={() => handleKeypad(key)}
              className="min-h-[42px] rounded-xl bg-surface-container-low/80 hover:bg-surface-container text-on-surface text-base font-semibold tabular-nums flex items-center justify-center transition-all active:scale-95"
            >
              {key === 'backspace' ? (
                <Delete size={18} className="text-on-surface-variant" />
              ) : (
                key
              )}
            </button>
          ))}
        </div>

        {/* Save Button */}
        <button
          type="submit"
          className="w-full min-h-[46px] rounded-xl bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99] whitespace-nowrap"
        >
          <CheckCircle2 size={18} />
          <span>
            {editingExpense
              ? lang === 'bm'
                ? 'Kemaskini Belanja'
                : 'Update Expense'
              : t(lang, 'save_expense')}
          </span>
        </button>
      </form>
    </div>
  );
};
````

### FILE: src/components/ReceiptScannerModal.tsx

````tsx
import { aiPost } from '../aiClient';
import { fileToResizedDataUrl } from '../imageUtils';
import React, { useState } from 'react';
import { t, translateCategory } from '../i18n';
import {
  dateKeyToMs,
  formatRM,
  formatShortDate,
  getMalaysiaDateParts,
  normalizeCategoryName,
  normalizePaymentMethod,
} from '../store';
import type { ExpenseCategory, Language, PaymentMethod } from '../types';
import type { SplitBillDraft } from './SplitBillWizard';

interface ScannedReceipt {
  merchant: string;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  subtotal: number;
  serviceCharge: number;
  sst: number;
  total: number;
  items: Array<{ name: string; amount: number }>;
  notes?: string;
}

interface ReceiptScannerModalProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
  onSavePersonalExpense: (payload: {
    amount: number;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    description: string;
    dateKey: string;
    dateMs: number;
    monthKey: string;
    dateLabel: string;
    isOneOff: boolean;
  }) => void;
  onSendToSplitWizard: (draft: SplitBillDraft) => void;
}

export const ReceiptScannerModal: React.FC<ReceiptScannerModalProps> = ({
  lang,
  isOpen,
  onClose,
  onSavePersonalExpense,
  onSendToSplitWizard,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanned, setScanned] = useState<ScannedReceipt | null>(null);

  if (!isOpen) return null;

  const analyzeImageDataUrl = async (dataUrl: string, mimeType: string) => {
    setScanning(true);
    setError(null);
    setScanned(null);
    try {
      const data = await aiPost<{ receipt?: ScannedReceipt }>('scan-receipt', {
        imageBase64: dataUrl,
        mimeType,
        lang,
      });
      if (!data.receipt) {
        throw new Error('Failed to scan receipt.');
      }
      setScanned(data.receipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to scan receipt.');
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(lang === 'bm' ? 'Sila pilih fail gambar.' : 'Please choose an image file.');
      return;
    }
    try {
      const { dataUrl, mimeType } = await fileToResizedDataUrl(file);
      setPreviewUrl(dataUrl);
      await analyzeImageDataUrl(dataUrl, mimeType);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this image.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="w-full max-w-xl glass-card bg-surface-container-lowest/95 rounded-2xl shadow-2xl p-6 flex flex-col gap-4 my-auto"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center">
              <span className="material-symbols-outlined">document_scanner</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-on-surface">{t(lang, 'scan_receipt')}</h2>
              <p className="text-xs text-on-surface-variant">
                {lang === 'en'
                  ? 'Upload a receipt photo to extract items, SST & service charge'
                  : 'Muat naik gambar resit untuk ekstrak item, SST & caj perkhidmatan'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={lang === 'en' ? 'Close' : 'Tutup'}
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <label className="w-full min-h-[52px] px-4 rounded-xl border-2 border-dashed border-primary/40 bg-primary-fixed/15 hover:bg-primary-fixed/25 flex items-center justify-center gap-2 cursor-pointer text-sm font-semibold text-primary transition-colors">
          <span className="material-symbols-outlined text-[20px]">upload_file</span>
          <span>{lang === 'en' ? 'Upload Receipt Image' : 'Muat Naik Gambar Resit'}</span>
          <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
        </label>

        {previewUrl && (
          <div className="max-h-44 overflow-hidden rounded-xl border border-outline-variant/40 bg-surface-container-low flex justify-center p-2">
            <img
              src={previewUrl}
              alt="Uploaded receipt preview"
              className="max-h-40 object-contain rounded-lg"
            />
          </div>
        )}

        {scanning && (
          <div className="py-6 flex items-center justify-center gap-2 text-sm font-semibold text-primary">
            <span className="material-symbols-outlined animate-spin">progress_activity</span>
            <span>
              {lang === 'en'
                ? 'Reading receipt with Gemini AI...'
                : 'Membaca resit dengan Gemini AI...'}
            </span>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-medium">
            {error}
          </div>
        )}

        {scanned && (
          <div className="rounded-xl bg-surface-container-low/80 border border-outline-variant/40 p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-on-surface">{scanned.merchant}</h3>
                <p className="text-xs text-on-surface-variant">
                  {translateCategory(lang, normalizeCategoryName(scanned.category))} ·{' '}
                  {normalizePaymentMethod(scanned.paymentMethod)}
                </p>
              </div>
              <span className="text-xl font-bold text-primary tabular-nums">
                {formatRM(scanned.total)}
              </span>
            </div>

            {scanned.items?.length > 0 && (
              <div className="border-t border-outline-variant/30 pt-2 space-y-1 text-xs">
                {scanned.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-on-surface-variant">
                    <span>{item.name}</span>
                    <span className="tabular-nums">{formatRM(item.amount)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const today = getMalaysiaDateParts();
                  onSavePersonalExpense({
                    amount: scanned.total,
                    category: normalizeCategoryName(scanned.category || 'Makan'),
                    paymentMethod: normalizePaymentMethod(scanned.paymentMethod || 'DuitNow'),
                    description: scanned.merchant,
                    dateKey: today.dateKey,
                    dateMs: dateKeyToMs(today.dateKey),
                    monthKey: today.monthKey,
                    dateLabel: formatShortDate(today.dateKey, lang),
                    isOneOff: false,
                  });
                  onClose();
                }}
                className="flex-1 min-h-[42px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
              >
                {lang === 'en' ? 'Save as Personal Expense' : 'Simpan Sebagai Belanja Peribadi'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSendToSplitWizard({
                    title: scanned.merchant,
                    subtotal: scanned.subtotal || scanned.total,
                    serviceCharge: scanned.serviceCharge > 0,
                    sst: scanned.sst > 0,
                    items: (scanned.items ?? []).map((it, idx) => ({
                      id: `scan-${idx}`,
                      name: it.name,
                      amount: it.amount,
                      assignedTo: [],
                    })),
                  });
                  onClose();
                }}
                className="flex-1 min-h-[42px] px-4 rounded-xl bg-surface-container-lowest border border-primary text-primary text-xs font-semibold hover:bg-primary-fixed/30"
              >
                {lang === 'en' ? 'Split with Housemates' : 'Bahagi Bersama Rakan Serumah'}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
````

### FILE: src/components/SplitBillWizard.tsx

````tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, SlidersHorizontal, Users } from 'lucide-react';
import { t } from '../i18n';
import {
  dateKeyToMs,
  formatRM,
  getMalaysiaDateParts,
  sanitizeDecimalDraft,
  validateAmountInput,
} from '../store';
import type { GroupBill, GroupSettlement, Housemate, Language, SplitGroup } from '../types';

export interface SplitBillDraft {
  title?: string;
  subtotal?: number;
  serviceCharge?: boolean;
  sst?: boolean;
  items?: Array<{ id: string; name: string; amount: number; assignedTo: string[] }>;
}

interface SplitBillWizardProps {
  lang: Language;
  group: SplitGroup;
  initialDraft?: SplitBillDraft | null;
  onCancel: () => void;
  onSaveBill: (payload: {
    bill: GroupBill;
    payer: Housemate;
    settlementsToCreate: Array<Omit<GroupSettlement, 'id'>>;
  }) => void;
}

type SplitMethod = 'Equal' | 'Exact' | '%' | 'Shares' | 'By Item';

export const SplitBillWizard: React.FC<SplitBillWizardProps> = ({
  lang,
  group,
  initialDraft,
  onCancel,
  onSaveBill,
}) => {
  const todayKey = getMalaysiaDateParts().dateKey;
  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialDraft ? 3 : 1);
  const [title, setTitle] = useState(initialDraft?.title || '');
  const [subtotalInput, setSubtotalInput] = useState(
    initialDraft?.subtotal ? initialDraft.subtotal.toFixed(2) : '',
  );
  const [billDateKey, setBillDateKey] = useState(todayKey);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [payerId, setPayerId] = useState(group.members[0]?.id || '');

  const [useServiceCharge, setUseServiceCharge] = useState(initialDraft?.serviceCharge ?? false);
  const [useSst, setUseSst] = useState(initialDraft?.sst ?? false);
  const [useRounding, setUseRounding] = useState(true);

  const [splitMethod, setSplitMethod] = useState<SplitMethod>('Equal');

  // Empty start for exact amounts (never pre-filled with 0.00 or 12.50)
  const [exactAmounts, setExactAmounts] = useState<Record<string, string>>({});

  const [percentages, setPercentages] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    const count = Math.max(1, group.members.length);
    const even = Math.floor(100 / count);
    group.members.forEach((m, idx) => {
      map[m.id] = idx === 0 ? 100 - even * (count - 1) : even;
    });
    return map;
  });

  const [shares, setShares] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    group.members.forEach((m) => {
      map[m.id] = 1;
    });
    return map;
  });

  const [billItems, setBillItems] = useState<
    Array<{ id: string; name: string; amount: number; assignedTo: string[] }>
  >(initialDraft?.items && initialDraft.items.length > 0 ? initialDraft.items : []);
  const [newItemName, setNewItemName] = useState('');
  const [newItemAmount, setNewItemAmount] = useState('');
  const [itemError, setItemError] = useState<string | null>(null);

  const subtotalInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (step === 1 && !initialDraft) {
      const timer = window.setTimeout(() => subtotalInputRef.current?.focus(), 60);
      return () => window.clearTimeout(timer);
    }
  }, [step, initialDraft]);

  const subtotal = Math.max(0, Number.parseFloat(subtotalInput) || 0);
  const serviceChargeAmt = useServiceCharge ? Math.round(subtotal * 0.1 * 100) / 100 : 0;
  const sstAmt = useSst ? Math.round((subtotal + serviceChargeAmt) * 0.06 * 100) / 100 : 0;
  const preRoundingTotal = Math.round((subtotal + serviceChargeAmt + sstAmt) * 100) / 100;
  const roundedTotal = useRounding
    ? Math.round(preRoundingTotal * 20) / 20
    : preRoundingTotal;
  const roundingDiff = Math.round((roundedTotal - preRoundingTotal) * 100) / 100;
  const total = Math.max(0, roundedTotal);

  const payer = group.members.find((m) => m.id === payerId) ?? group.members[0];

  const memberShares = useMemo(() => {
    const result: Record<string, { amount: number; subtitle: string }> = {};
    const count = group.members.length || 1;

    if (splitMethod === 'Equal') {
      const base = Math.floor((total / count) * 100) / 100;
      const remainder = Math.round((total - base * count) * 100) / 100;
      const pct = Math.round(100 / count);
      group.members.forEach((m, idx) => {
        result[m.id] = {
          amount: idx === 0 ? Math.round((base + remainder) * 100) / 100 : base,
          subtitle: lang === 'en' ? `${pct}% · Equal share` : `${pct}% · Bahagi sama`,
        };
      });
    } else if (splitMethod === 'Exact') {
      group.members.forEach((m) => {
        const val = Math.max(0, Number.parseFloat(exactAmounts[m.id] || '0') || 0);
        const pct = total > 0 ? Math.round((val / total) * 100) : 0;
        result[m.id] = {
          amount: val,
          subtitle: lang === 'en' ? `${pct}% · Exact RM` : `${pct}% · Jumlah tepat`,
        };
      });
    } else if (splitMethod === '%') {
      group.members.forEach((m) => {
        const pct = percentages[m.id] ?? 0;
        const val = Math.round(((total * pct) / 100) * 100) / 100;
        result[m.id] = {
          amount: val,
          subtitle: `${pct}%`,
        };
      });
    } else if (splitMethod === 'Shares') {
      const totalShares = group.members.reduce((acc, m) => acc + (shares[m.id] ?? 1), 0) || 1;
      group.members.forEach((m) => {
        const s = shares[m.id] ?? 1;
        const val = Math.round(((total * s) / totalShares) * 100) / 100;
        const pct = Math.round((s / totalShares) * 100);
        result[m.id] = {
          amount: val,
          subtitle: `${s}x ${lang === 'en' ? 'share' : 'bahagian'} · ${pct}%`,
        };
      });
    } else {
      const memberItemTotals: Record<string, number> = {};
      group.members.forEach((m) => (memberItemTotals[m.id] = 0));
      let itemsSum = 0;
      for (const item of billItems) {
        const assignees = item.assignedTo.length > 0 ? item.assignedTo : group.members.map((m) => m.id);
        const perPerson = item.amount / assignees.length;
        itemsSum += item.amount;
        for (const id of assignees) {
          memberItemTotals[id] = (memberItemTotals[id] ?? 0) + perPerson;
        }
      }
      const scale = itemsSum > 0 ? total / itemsSum : 1;
      group.members.forEach((m) => {
        const raw = (memberItemTotals[m.id] ?? 0) * scale;
        const amt = Math.round(raw * 100) / 100;
        const pct = total > 0 ? Math.round((amt / total) * 100) : 0;
        result[m.id] = {
          amount: amt,
          subtitle: `${pct}% · ${lang === 'en' ? 'Itemized' : 'Ikut item'}`,
        };
      });
    }

    return result;
  }, [splitMethod, group.members, total, exactAmounts, percentages, shares, billItems, lang]);

  const splitSum = useMemo(
    () =>
      Math.round(
        group.members.reduce((acc, m) => acc + (memberShares[m.id]?.amount ?? 0), 0) * 100,
      ) / 100,
    [group.members, memberShares],
  );

  const isBalanced =
    total > 0 &&
    (splitMethod === '%'
      ? group.members.reduce((acc, m) => acc + (percentages[m.id] ?? 0), 0) === 100
      : Math.abs(splitSum - total) <= 0.05);

  const handleStep1Next = () => {
    const check = validateAmountInput(subtotalInput, lang);
    if (!check.valid) {
      setStep1Error(check.error || null);
      subtotalInputRef.current?.focus();
      return;
    }
    setStep1Error(null);
    setStep(2);
  };

  const handleConfirmSave = () => {
    if (!payer || total <= 0) return;
    const cleanDateKey = /^\d{4}-\d{2}-\d{2}$/.test(billDateKey) ? billDateKey : todayKey;
    const dateMs = dateKeyToMs(cleanDateKey);
    const monthKey = cleanDateKey.slice(0, 7);
    const billId = `bill-${Date.now()}`;
    const cleanTitle = title.trim() || (lang === 'bm' ? 'Bil Kongsi' : 'Shared Bill');

    const bill: GroupBill = {
      id: billId,
      groupId: group.id,
      title: cleanTitle,
      subtotal,
      serviceCharge: serviceChargeAmt,
      sst: sstAmt,
      total,
      payerMemberId: payer.id,
      payerName: payer.name,
      splitMethod,
      dateMs,
      dateKey: cleanDateKey,
      monthKey,
    };

    const newSettlements: Array<Omit<GroupSettlement, 'id'>> = group.members
      .filter((m) => m.id !== payer.id && (memberShares[m.id]?.amount ?? 0) > 0)
      .map((m) => ({
        groupId: group.id,
        billId,
        fromMemberId: m.id,
        fromName: m.name,
        fromInitials: m.initials,
        toMemberId: payer.id,
        toName: payer.name,
        toInitials: payer.initials,
        description: cleanTitle,
        amount: memberShares[m.id].amount,
        duitNowPhone: payer.phone || '',
        status: 'action_needed',
        dateMs,
        dateKey: cleanDateKey,
        monthKey,
      }));

    onSaveBill({
      bill,
      payer,
      settlementsToCreate: newSettlements,
    });
  };

  const stepsMeta: Array<{ num: 1 | 2 | 3 | 4; label: string }> = [
    { num: 1, label: t(lang, 'step_details') },
    { num: 2, label: t(lang, 'step_paid_by') },
    { num: 3, label: t(lang, 'step_split') },
    { num: 4, label: t(lang, 'step_review') },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/40 text-sm font-semibold text-on-surface hover:bg-surface-container/60 transition-all min-h-[42px]"
          >
            <ArrowLeft size={16} className="text-primary" />
            <span>
              {t(lang, 'back_to_group')} {group.name}
            </span>
          </button>
          <h1 className="text-[24px] sm:text-[28px] leading-9 font-bold text-on-surface tracking-[-0.015em]">
            {group.name} · {t(lang, 'split_bill_title')}
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3.5 py-1 text-xs font-semibold text-on-primary-fixed-variant">
            <Users size={15} className="text-primary" />
            {group.members.length} {lang === 'en' ? 'Members' : 'Ahli'}
          </span>
        </div>
      </div>

      {/* 4-Step Progress Bar */}
      <div className="rounded-xl bg-surface-container-lowest/80 backdrop-blur-md p-4 border border-outline-variant/30 shadow-sm">
        <div className="grid grid-cols-4 gap-2">
          {stepsMeta.map((item, idx) => {
            const isDone = step > item.num;
            const isActive = step === item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => {
                  if (item.num > 1 && subtotal <= 0) {
                    handleStep1Next();
                    return;
                  }
                  setStep(item.num);
                }}
                className="flex items-center gap-2.5 text-left group"
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-all ${
                    isDone
                      ? 'bg-success text-on-primary'
                      : isActive
                        ? 'bg-primary text-on-primary shadow-sm ring-4 ring-primary-fixed/50'
                        : 'bg-surface-container text-on-surface-variant group-hover:bg-surface-container-high'
                  }`}
                >
                  {isDone ? <Check size={16} /> : item.num}
                </div>
                <div className="hidden sm:flex flex-col">
                  <span
                    className={`text-[11px] font-medium ${
                      isDone
                        ? 'text-success'
                        : isActive
                          ? 'text-primary'
                          : 'text-on-surface-variant'
                    }`}
                  >
                    Step {item.num}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      isActive ? 'text-primary' : 'text-on-surface'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
                {idx < 3 && (
                  <div
                    className={`hidden md:block flex-1 h-0.5 rounded-full ml-1 ${
                      isDone
                        ? 'bg-success/40'
                        : isActive
                          ? 'bg-primary/40'
                          : 'bg-outline-variant/40'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: Details */}
      {step === 1 && (
        <section className="glass-card rounded-2xl p-6 max-w-2xl w-full mx-auto flex flex-col gap-5">
          <h2 className="text-[20px] font-semibold text-on-surface">
            {lang === 'en' ? '1. Bill Details' : '1. Butiran Bil'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-on-surface-variant" htmlFor="bill-title">
                {t(lang, 'description')}
              </label>
              <input
                id="bill-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={lang === 'bm' ? 'cth. Makan Malam Tomyam' : 'e.g. Tomyam Dinner'}
                className="w-full min-h-[44px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-on-surface-variant" htmlFor="bill-date">
                {t(lang, 'date')}
              </label>
              <input
                id="bill-date"
                type="date"
                value={billDateKey}
                onChange={(e) => setBillDateKey(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-on-surface-variant" htmlFor="bill-subtotal">
              Subtotal (RM)
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 text-sm font-bold text-on-surface-variant select-none">
                RM
              </span>
              <input
                ref={subtotalInputRef}
                id="bill-subtotal"
                type="text"
                inputMode="decimal"
                autoFocus
                value={subtotalInput}
                onChange={(e) => {
                  setStep1Error(null);
                  setSubtotalInput(sanitizeDecimalDraft(e.target.value));
                }}
                placeholder="0.00"
                className="w-full min-h-[46px] pl-12 pr-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-lg font-bold tabular-nums text-on-surface placeholder:text-outline/50 focus:outline-none focus:border-primary"
              />
            </div>
            {step1Error && (
              <p role="alert" className="text-xs font-semibold text-danger mt-1">
                {step1Error}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] px-5 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface-container"
            >
              {lang === 'en' ? 'Cancel' : 'Batal'}
            </button>
            <button
              type="button"
              onClick={handleStep1Next}
              className="min-h-[44px] px-6 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Next: Paid By' : 'Seterusnya: Dibayar Oleh'}
            </button>
          </div>
        </section>
      )}

      {/* Step 2: Paid By */}
      {step === 2 && (
        <section className="glass-card rounded-2xl p-6 max-w-2xl w-full mx-auto flex flex-col gap-5">
          <h2 className="text-[20px] font-semibold text-on-surface">
            {lang === 'en' ? '2. Who paid for this bill?' : '2. Siapa yang membayar bil ini?'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {group.members.map((m) => {
              const selected = payerId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPayerId(m.id)}
                  className={`p-4 rounded-xl border flex items-center gap-3 text-left transition-all ${
                    selected
                      ? 'bg-primary-fixed/40 border-primary shadow-sm'
                      : 'bg-surface-container-lowest/80 border-outline-variant/40 hover:bg-surface-container-low'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 ${m.avatarClass}`}
                  >
                    {m.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-on-surface truncate">{m.name}</p>
                    <p className="text-xs text-on-surface-variant tabular-nums truncate">
                      {m.phone || (lang === 'bm' ? 'Tiada no. telefon' : 'No phone added')}
                    </p>
                  </div>
                  {selected && <CheckCircle2 size={18} className="text-primary shrink-0" />}
                </button>
              );
            })}
          </div>
          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[44px] px-5 rounded-xl border border-primary text-primary text-sm font-semibold hover:bg-surface-container/60"
            >
              {t(lang, 'back')}
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="min-h-[44px] px-6 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Next: Split & Charges' : 'Seterusnya: Bahagi & Caj'}
            </button>
          </div>
        </section>
      )}

      {/* Step 3: Split & Malaysian Charges Editor */}
      {step === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 flex flex-col gap-6">
            <section className="glass-card rounded-xl p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                    {title || (lang === 'bm' ? 'Bil Kongsi' : 'Shared Bill')}
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {lang === 'en' ? 'Paid by' : 'Dibayar oleh'} {payer?.name} · {billDateKey}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
                >
                  {lang === 'en' ? 'Edit' : 'Ubah'}
                </button>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-outline-variant/30">
                <span className="text-sm text-on-surface-variant">Subtotal</span>
                <span className="text-[18px] font-semibold text-on-surface tabular-nums">
                  {formatRM(subtotal)}
                </span>
              </div>
            </section>

            <section className="glass-card rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                  {t(lang, 'malaysian_charges')}
                </h2>
                <SlidersHorizontal size={18} className="text-primary" />
              </div>

              <div className="flex flex-col gap-3">
                <label className="flex items-center justify-between min-h-[40px] cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={useServiceCharge}
                      onChange={(e) => setUseServiceCharge(e.target.checked)}
                      className="h-5 w-5 rounded border-outline text-primary cursor-pointer"
                    />
                    <span className="text-sm text-on-surface">{t(lang, 'service_charge')}</span>
                  </div>
                  <span className="text-sm font-semibold text-on-surface tabular-nums">
                    {formatRM(serviceChargeAmt)}
                  </span>
                </label>

                <label className="flex items-center justify-between min-h-[40px] cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={useSst}
                      onChange={(e) => setUseSst(e.target.checked)}
                      className="h-5 w-5 rounded border-outline text-primary cursor-pointer"
                    />
                    <span className="text-sm text-on-surface">{t(lang, 'sst_charge')}</span>
                  </div>
                  <span className="text-sm font-semibold text-on-surface tabular-nums">
                    {formatRM(sstAmt)}
                  </span>
                </label>

                <label className="flex items-center justify-between min-h-[40px] cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={useRounding}
                      onChange={(e) => setUseRounding(e.target.checked)}
                      className="h-5 w-5 rounded border-outline text-primary cursor-pointer"
                    />
                    <span className="text-sm text-on-surface">{t(lang, 'cash_rounding')}</span>
                  </div>
                  <span className="text-sm font-semibold text-success tabular-nums">
                    {roundingDiff < 0
                      ? `-${formatRM(Math.abs(roundingDiff))}`
                      : formatRM(roundingDiff)}
                  </span>
                </label>

                <div className="flex items-center justify-between pt-4 border-t border-outline-variant/30">
                  <span className="text-[18px] font-semibold text-on-surface">Total</span>
                  <span className="text-[22px] font-semibold text-primary tabular-nums">
                    {formatRM(total)}
                  </span>
                </div>
              </div>
            </section>
          </div>

          <div className="lg:col-span-7">
            <section className="glass-card rounded-xl p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                  {t(lang, 'split_method')}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold ${
                    isBalanced
                      ? 'bg-success/15 text-success'
                      : 'bg-error-container text-danger'
                  }`}
                >
                  {isBalanced ? t(lang, 'balanced') : t(lang, 'unbalanced')}
                </span>
              </div>

              <div role="tablist" aria-label="Split Method" className="flex flex-wrap gap-2">
                {(['Equal', 'Exact', '%', 'Shares', 'By Item'] as SplitMethod[]).map((method) => {
                  const active = splitMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSplitMethod(method)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold min-h-[40px] transition-all whitespace-nowrap ${
                        active
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                      }`}
                    >
                      {method}
                    </button>
                  );
                })}
              </div>

              {splitMethod === 'By Item' && (
                <div className="rounded-xl bg-surface-container-low/60 p-4 border border-outline-variant/40 flex flex-col gap-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={newItemName}
                      onChange={(e) => {
                        setItemError(null);
                        setNewItemName(e.target.value);
                      }}
                      placeholder={lang === 'en' ? 'Item name (e.g. Teh Tarik)' : 'Nama item'}
                      className="flex-1 min-w-[140px] min-h-[38px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
                    />
                    <div className="relative flex items-center">
                      <span className="absolute left-2.5 text-[11px] font-bold text-on-surface-variant">
                        RM
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={newItemAmount}
                        onChange={(e) => {
                          setItemError(null);
                          setNewItemAmount(sanitizeDecimalDraft(e.target.value));
                        }}
                        placeholder="0.00"
                        className="w-28 min-h-[38px] pl-9 pr-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs tabular-nums"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const check = validateAmountInput(newItemAmount, lang);
                        if (!newItemName.trim() || !check.valid) {
                          setItemError(check.error || (lang === 'bm' ? 'Masukkan nama & jumlah.' : 'Enter item name and amount.'));
                          return;
                        }
                        setBillItems((prev) => [
                          ...prev,
                          {
                            id: `item-${Date.now()}`,
                            name: newItemName.trim(),
                            amount: check.value,
                            assignedTo: group.members.map((m) => m.id),
                          },
                        ]);
                        setNewItemName('');
                        setNewItemAmount('');
                      }}
                      className="min-h-[38px] px-3 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                    >
                      + {t(lang, 'add')}
                    </button>
                  </div>
                  {itemError && <p className="text-xs text-danger font-semibold">{itemError}</p>}
                  <div className="space-y-2">
                    {billItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-lg bg-surface-container-lowest/80 flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>{item.name}</span>
                          <span className="tabular-nums">{formatRM(item.amount)}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {group.members.map((m) => {
                            const checked = item.assignedTo.includes(m.id);
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  setBillItems((prev) =>
                                    prev.map((bi) => {
                                      if (bi.id !== item.id) return bi;
                                      const next = checked
                                        ? bi.assignedTo.filter((id) => id !== m.id)
                                        : [...bi.assignedTo, m.id];
                                      return { ...bi, assignedTo: next.length ? next : [m.id] };
                                    }),
                                  );
                                }}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                                  checked
                                    ? 'bg-primary text-on-primary'
                                    : 'bg-surface-container text-on-surface-variant'
                                }`}
                              >
                                {m.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                {group.members.map((m) => {
                  const share = memberShares[m.id] ?? { amount: 0, subtitle: '' };
                  const isPayer = m.id === payer?.id;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-4 rounded-xl bg-surface-container-low/70 p-4 min-h-[64px]"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${m.avatarClass}`}
                        >
                          {m.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-on-surface truncate">
                              {m.name}
                            </span>
                            {isPayer && (
                              <span className="rounded-full bg-secondary-fixed px-2 py-0.5 text-[11px] font-medium text-on-secondary-fixed-variant">
                                {lang === 'en' ? 'Payer' : 'Pembayar'}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-on-surface-variant">{share.subtitle}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {splitMethod === 'Exact' && (
                          <div className="relative flex items-center">
                            <span className="absolute left-2 text-[11px] font-bold text-on-surface-variant">
                              RM
                            </span>
                            <input
                              type="text"
                              inputMode="decimal"
                              placeholder="0.00"
                              value={exactAmounts[m.id] ?? ''}
                              onChange={(e) =>
                                setExactAmounts((prev) => ({
                                  ...prev,
                                  [m.id]: sanitizeDecimalDraft(e.target.value),
                                }))
                              }
                              className="w-28 min-h-[38px] pl-8 pr-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-right text-sm font-semibold tabular-nums"
                            />
                          </div>
                        )}
                        {splitMethod === '%' && (
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={percentages[m.id] ?? 0}
                            onChange={(e) =>
                              setPercentages((prev) => ({
                                ...prev,
                                [m.id]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                              }))
                            }
                            className="w-20 min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-right text-sm font-semibold tabular-nums"
                          />
                        )}
                        {splitMethod === 'Shares' && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setShares((prev) => ({
                                  ...prev,
                                  [m.id]: Math.max(0, (prev[m.id] ?? 1) - 1),
                                }))
                              }
                              className="w-8 h-8 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm font-bold"
                            >
                              -
                            </button>
                            <span className="w-7 text-center text-sm font-semibold tabular-nums">
                              {shares[m.id] ?? 1}x
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setShares((prev) => ({
                                  ...prev,
                                  [m.id]: (prev[m.id] ?? 1) + 1,
                                }))
                              }
                              className="w-8 h-8 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm font-bold"
                            >
                              +
                            </button>
                          </div>
                        )}
                        <span className="text-[18px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                          {formatRM(share.amount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-lowest border border-primary text-primary px-6 py-2 text-sm font-semibold min-h-[44px] hover:bg-surface-container/60"
                >
                  {t(lang, 'back')}
                </button>
                <button
                  type="button"
                  disabled={!isBalanced}
                  onClick={() => setStep(4)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary text-on-primary px-8 py-2 text-sm font-semibold min-h-[44px] shadow-sm hover:bg-primary-container disabled:opacity-50"
                >
                  <span>{t(lang, 'review_and_save')}</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Step 4: Review & Confirm */}
      {step === 4 && payer && (
        <section className="glass-card rounded-2xl p-6 max-w-2xl w-full mx-auto flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[22px] font-bold text-on-surface">
                {title || (lang === 'bm' ? 'Bil Kongsi' : 'Shared Bill')}
              </h2>
              <p className="text-sm text-on-surface-variant">
                {lang === 'en' ? 'Paid by' : 'Dibayar oleh'} {payer.name} · {billDateKey} ·{' '}
                {lang === 'en' ? 'Total' : 'Jumlah'}:{' '}
                <strong className="text-primary tabular-nums">{formatRM(total)}</strong>
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-3 py-1 text-xs font-semibold text-success">
              <CheckCircle2 size={14} />
              {t(lang, 'balanced')}
            </span>
          </div>

          <div className="divide-y divide-outline-variant/30 rounded-xl bg-surface-container-low/60 p-4">
            {group.members.map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between text-sm">
                <span className="font-semibold text-on-surface">
                  {m.name}{' '}
                  {m.id === payer.id
                    ? lang === 'en'
                      ? '(Payer)'
                      : '(Pembayar)'
                    : `→ ${payer.name}`}
                </span>
                <span className="font-bold tabular-nums text-on-surface">
                  {formatRM(memberShares[m.id]?.amount ?? 0)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="min-h-[44px] px-5 rounded-xl border border-primary text-primary text-sm font-semibold hover:bg-surface-container/60"
            >
              {t(lang, 'back')}
            </button>
            <button
              type="button"
              onClick={handleConfirmSave}
              className="min-h-[44px] px-6 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container shadow-sm flex items-center gap-2"
            >
              <CheckCircle2 size={16} />
              <span>{lang === 'en' ? 'Save Split Bill' : 'Simpan Bil Kongsi'}</span>
            </button>
          </div>
        </section>
      )}
    </>
  );
};
````

### FILE: firestore.rules.test.ts

````ts
/**
 * Dirty Dozen Security Rule Verification Cases (Phase 0 TDD)
 * Designed for @firebase/rules-unit-testing against firestore.rules.
 */
export const dirtyDozenSecurityCases = [
  {
    name: '1. Unauthenticated read on user expenses must fail',
    auth: null,
    operation: 'get',
    path: 'users/uid1/expenses/exp1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Cross-tenant PII read on private/info must fail',
    auth: { uid: 'uid2', email_verified: true },
    operation: 'get',
    path: 'users/uid1/private/info',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Unverified email write must fail',
    auth: { uid: 'uid1', email_verified: false },
    operation: 'create',
    path: 'users/uid1/expenses/exp1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Identity spoofing ownerId on create must fail',
    auth: { uid: 'uid1', email_verified: true },
    operation: 'create',
    path: 'users/uid1/expenses/exp1',
    payload: { ownerId: 'uid2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Shadow ghost field injection on user profile must fail',
    auth: { uid: 'uid1', email_verified: true },
    operation: 'create',
    path: 'users/uid1',
    payload: { ownerId: 'uid1', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Invalid document ID poisoning must fail',
    auth: { uid: 'uid1', email_verified: true },
    operation: 'create',
    path: 'users/uid1/expenses/bad$id',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Client timestamp spoofing on create must fail',
    auth: { uid: 'uid1', email_verified: true },
    operation: 'create',
    path: 'users/uid1/expenses/exp1',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Mutating immutable createdAt or ownerId on update must fail',
    auth: { uid: 'uid1', email_verified: true },
    operation: 'update',
    path: 'users/uid1/expenses/exp1',
    payload: { ownerId: 'uid2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Orphaned group member without parent group must fail',
    auth: { uid: 'uid1', email_verified: true },
    operation: 'create',
    path: 'users/uid1/groups/missingGroup/members/m1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Orphaned settlement referencing missing groupId must fail',
    auth: { uid: 'uid1', email_verified: true },
    operation: 'create',
    path: 'users/uid1/settlements/s1',
    payload: { groupId: 'missingGroup' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Terminal state bypass on settled settlement must fail',
    auth: { uid: 'uid1', email_verified: true },
    operation: 'update',
    path: 'users/uid1/settlements/s_settled',
    payload: { status: 'action_needed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Oversized string payload (> 120 chars description) must fail',
    auth: { uid: 'uid1', email_verified: true },
    operation: 'create',
    path: 'users/uid1/expenses/exp_long',
    payload: { description: 'A'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
] as const;
````

### FILE: tests/ai-handler.test.ts

````ts
import { exportJWK, generateKeyPair, SignJWT, createLocalJWKSet } from 'jose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createAiHandler,
  resetRateLimitsForTests,
  verifyFirebaseIdToken,
  type AiRequest,
  type AiResponse,
} from '../api/ai/[action]';

const PROJECT = 'test-project';

function makeRes() {
  const out: { status: number; body: unknown; headers: Record<string, string> } = {
    status: 200,
    body: undefined,
    headers: {},
  };
  const res: AiResponse = {
    setHeader: (k, v) => {
      out.headers[k] = v;
    },
    status: (code) => {
      out.status = code;
      return res;
    },
    json: (data) => {
      out.body = data;
    },
    end: () => {},
  };
  return { res, out };
}

function makeReq(
  opts: Partial<AiRequest> & { action?: string; token?: string | null } = {},
): AiRequest {
  const headers: Record<string, string> = {};
  if (opts.token !== null) headers.authorization = `Bearer ${opts.token ?? 'good-token'}`;
  return {
    method: 'POST',
    url: `/api/ai/${opts.action ?? 'chat'}`,
    headers,
    body: opts.body ?? { message: 'Boleh tak saya belanja RM 20?', lang: 'bm' },
    ...opts,
  } as AiRequest;
}

const fakeGenerate = vi.fn(async () => ({ text: 'Boleh, tapi jaga bajet ya.' }));

function makeHandler() {
  return createAiHandler({
    verifyToken: async (t) => {
      if (t !== 'good-token') throw new Error('bad token');
      return { uid: 'user-1' };
    },
    getClient: () => ({ models: { generateContent: fakeGenerate } }) as never,
    now: () => 1_700_000_000_000,
  });
}

beforeEach(() => {
  resetRateLimitsForTests();
  fakeGenerate.mockClear();
});

describe('AI endpoint security', () => {
  it('rejects requests without a token', async () => {
    const { res, out } = makeRes();
    await makeHandler()(makeReq({ token: null }), res);
    expect(out.status).toBe(401);
    expect(fakeGenerate).not.toHaveBeenCalled();
  });

  it('rejects an invalid token', async () => {
    const { res, out } = makeRes();
    await makeHandler()(makeReq({ token: 'forged' }), res);
    expect(out.status).toBe(401);
    expect(fakeGenerate).not.toHaveBeenCalled();
  });

  it('only allows POST and known actions', async () => {
    const a = makeRes();
    await makeHandler()(makeReq({ method: 'GET' }), a.res);
    expect(a.out.status).toBe(405);
    const b = makeRes();
    await makeHandler()(makeReq({ action: 'admin' }), b.res);
    expect(b.out.status).toBe(404);
  });

  it('answers a valid chat request', async () => {
    const { res, out } = makeRes();
    await makeHandler()(makeReq(), res);
    expect(out.status).toBe(200);
    expect(out.body).toEqual({ reply: 'Boleh, tapi jaga bajet ya.' });
  });

  it('rate-limits a single user', async () => {
    const handler = makeHandler();
    for (let i = 0; i < 40; i++) {
      const { res, out } = makeRes();
      await handler(makeReq(), res);
      expect(out.status).toBe(200);
    }
    const { res, out } = makeRes();
    await handler(makeReq(), res);
    expect(out.status).toBe(429);
    expect(out.headers['Retry-After']).toBeDefined();
  });

  it('validates input before calling Gemini', async () => {
    const long = makeRes();
    await makeHandler()(makeReq({ body: { message: 'x'.repeat(2001) } }), long.res);
    expect(long.out.status).toBe(400);

    const badMime = makeRes();
    await makeHandler()(
      makeReq({
        action: 'scan-receipt',
        body: { imageBase64: 'AAAA', mimeType: 'application/pdf' },
      }),
      badMime.res,
    );
    expect(badMime.out.status).toBe(400);

    const huge = makeRes();
    await makeHandler()(
      makeReq({
        action: 'scan-receipt',
        body: { imageBase64: 'A'.repeat(4_500_000), mimeType: 'image/jpeg' },
      }),
      huge.res,
    );
    expect(huge.out.status).toBe(413);
    expect(fakeGenerate).not.toHaveBeenCalled();
  });

  it('does not leak internal errors', async () => {
    const handler = createAiHandler({
      verifyToken: async () => ({ uid: 'user-2' }),
      getClient: () =>
        ({
          models: {
            generateContent: async () => {
              throw new Error('secret upstream detail');
            },
          },
        }) as never,
      now: () => 1,
    });
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { res, out } = makeRes();
    await handler(makeReq(), res);
    quiet.mockRestore();
    expect(out.status).toBe(500);
    expect(JSON.stringify(out.body)).not.toContain('secret');
  });
});

describe('verifyFirebaseIdToken', () => {
  async function setup() {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const jwk = { ...(await exportJWK(publicKey)), alg: 'RS256', use: 'sig', kid: 'k1' };
    const keys = createLocalJWKSet({ keys: [jwk] });
    const sign = (claims: { iss?: string; aud?: string; sub?: string; exp?: string }) =>
      new SignJWT({})
        .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
        .setIssuer(claims.iss ?? `https://securetoken.google.com/${PROJECT}`)
        .setAudience(claims.aud ?? PROJECT)
        .setSubject(claims.sub ?? 'uid-123')
        .setIssuedAt()
        .setExpirationTime(claims.exp ?? '1h')
        .sign(privateKey);
    return { keys, sign };
  }

  it('accepts a correctly signed Firebase token', async () => {
    const { keys, sign } = await setup();
    await expect(verifyFirebaseIdToken(await sign({}), keys, PROJECT)).resolves.toEqual({
      uid: 'uid-123',
    });
  });

  it('rejects the wrong project, expired, or tampered tokens', async () => {
    const { keys, sign } = await setup();
    await expect(
      verifyFirebaseIdToken(await sign({ aud: 'other-project' }), keys, PROJECT),
    ).rejects.toThrow();
    await expect(
      verifyFirebaseIdToken(await sign({ exp: '-1m' }), keys, PROJECT),
    ).rejects.toThrow();
    const good = await sign({});
    await expect(
      verifyFirebaseIdToken(good.slice(0, -4) + 'AAAA', keys, PROJECT),
    ).rejects.toThrow();
  });
});
````
