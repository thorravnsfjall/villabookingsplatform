# Instagram AI Chatbot Setup Guide

## Overview

Your villa booking platform now includes an AI-powered Instagram chatbot that automatically handles guest inquiries, provides real-time availability, and processes booking requests through DMs.

## Architecture

The system consists of:

1. **Database Layer** - Stores conversations, users, and chatbot settings
2. **Edge Functions** - Serverless handlers for availability, webhooks, and AI responses
3. **Admin Dashboard** - View and manage conversations
4. **AI Integration** - Claude API for intelligent responses

## Setup Steps

### 1. Create Meta Business App

1. Go to [Meta Developer Portal](https://developers.facebook.com)
2. Create or select your app
3. Add "WhatsApp Business Platform" product
4. In Settings > Basic, note your **App ID** and **App Secret**

### 2. Configure Instagram/WhatsApp Business Account

1. In your app, go to WhatsApp > Getting Started
2. Create or link a **Business Account**
3. Create a **Phone Number ID** (this receives messages)
4. Generate a **Permanent Access Token** for your account

### 3. Set Environment Variables

Add these secrets to your Supabase Edge Functions:

```
INSTAGRAM_VERIFY_TOKEN=any_random_string_you_choose
INSTAGRAM_APP_SECRET=your_app_secret_from_meta
INSTAGRAM_ACCESS_TOKEN=your_permanent_access_token
INSTAGRAM_PHONE_NUMBER_ID=your_phone_number_id
CLAUDE_API_KEY=your_claude_api_key
```

To add these:
- Go to your Supabase project dashboard
- Settings > Edge Functions > Secrets
- Add each environment variable

### 4. Configure Webhook in Meta App

1. In your Meta app > WhatsApp > Configuration
2. Set **Webhook URL** to:
   ```
   https://your-project-url.supabase.co/functions/v1/instagram-webhook
   ```
3. Set **Verify Token** to the value you created above
4. Subscribe to **messages** and **message_status** webhooks

### 5. Verify Webhook (Important)

When you save the webhook URL, Meta will send a verification request. The system automatically handles this:
- GET request with `hub.mode=subscribe`
- Returns your verify token

If verification fails:
- Check that `INSTAGRAM_VERIFY_TOKEN` matches exactly
- Verify webhook URL is accessible (no typos)
- Check that instagram-webhook function is deployed

### 6. Get Claude API Key

1. Visit [Anthropic Console](https://console.anthropic.com)
2. Create an API key
3. Add to environment variables as `CLAUDE_API_KEY`

## How It Works

### Message Flow

```
User sends Instagram DM
    ↓
Webhook receives message (instagram-webhook)
    ↓
Store message in instagram_conversations
    ↓
Generate AI response (instagram-chatbot-response)
    ├─ Detect intent (availability check, pricing, etc)
    ├─ Fetch availability from database
    ├─ Call Claude API with context
    ├─ Send response back via Instagram API
    └─ Store assistant response
```

### Availability API

The `instagram-availability` function returns:
- Next 30 available dates
- Nightly rate
- Cleaning fee
- Currency

Called automatically when users ask about dates.

### AI Response Generation

Claude-3.5-Sonnet is used to generate conversational responses that:
- Answer amenity questions
- Provide availability info
- Suggest booking
- Maintain friendly tone
- Stay under Instagram message limits

## Admin Dashboard

### Instagram Tab Features

- **Real-time Metrics**
  - Active Users
  - Conversion Rate
  - Total Messages
  - Average Response Ratio

- **User Management**
  - View all users by last message
  - See conversion status
  - View full conversation history
  - Track which users converted to bookings

- **Settings Panel**
  - View webhook URL for verification
  - See required environment variables
  - Configuration checklist

## Intent Detection

The system automatically detects user intent:

- **availability_check**: "When are you available?" "What dates?"
- **amenities_question**: "Do you have WiFi?" "Pool?"
- **pricing_question**: "How much?" "What's the rate?"
- **booking_request**: "I want to book" "Reserve for July"
- **greeting**: "Hi" "Hello"
- **general_inquiry**: Other questions

Each intent triggers tailored AI responses.

## Database Schema

### instagram_users
Tracks individual users and their interaction history
- `instagram_user_id`: Unique identifier from Meta
- `conversation_count`: Number of messages exchanged
- `booking_converted`: Whether user made a booking
- `last_message_date`: For sorting recent contacts

### instagram_conversations
Stores all messages for context and history
- `message_type`: "user" or "assistant"
- `content`: Message text
- `intent`: Detected user intent
- `referenced_dates`: Any dates mentioned

### chatbot_settings
Configuration for AI behavior
- `system_prompt`: Instructions for Claude
- `max_response_length`: Character limit
- `auto_booking_link_format`: URL template for bookings

## Booking Attribution

When a user converts:
1. Admin manually creates booking in dashboard
2. Set source to "instagram"
3. Link to instagram user via notes
4. System tracks instagram → booking conversion

Conversion Rate = Users with bookings / Total users

## Testing

### Test the Webhook

```bash
curl -X POST https://your-project.supabase.co/functions/v1/instagram-webhook \
  -H "Content-Type: application/json" \
  -H "X-Hub-Signature-256: sha256=test" \
  -d '{
    "entry": [{
      "changes": [{
        "field": "messages",
        "value": {
          "messages": [{
            "from": "1234567890",
            "type": "text",
            "text": {"body": "Hi, are you available July 15?"},
            "timestamp": "1234567890"
          }]
        }
      }]
    }]
  }'
```

### Check Logs

1. Go to Supabase Dashboard > Edge Functions
2. Click on function name
3. View execution logs for errors

Common issues:
- `Invalid signature`: INSTAGRAM_APP_SECRET doesn't match
- `Missing configuration`: Environment variables not set
- `Database error`: Check table names and permissions

## Customization

### Change System Prompt

1. Go to Instagram settings in admin dashboard
2. Note the chatbot_settings table
3. Update `system_prompt` in database:

```sql
UPDATE chatbot_settings
SET system_prompt = 'Your custom prompt here...'
WHERE property_id = 'villa-1';
```

### Adjust Response Limits

```sql
UPDATE chatbot_settings
SET max_response_length = 300  -- Character limit for messages
WHERE property_id = 'villa-1';
```

### Add Custom Amenities Text

```sql
UPDATE chatbot_settings
SET custom_amenities_description = 'We have a private infinity pool, 5-star chef kitchen,...'
WHERE property_id = 'villa-1';
```

## Troubleshooting

### No messages appearing in dashboard

1. Check webhook configuration in Meta app settings
2. Verify webhook URL is accessible
3. Check INSTAGRAM_VERIFY_TOKEN matches Meta settings
4. Look at Edge Functions logs for errors

### AI responses are generic

1. Improve the system_prompt in chatbot_settings
2. Add more context about your villa
3. Check CLAUDE_API_KEY is valid
4. Ensure hotel details are in custom_amenities_description

### Messages sent but no response

1. Check CLAUDE_API_KEY is valid
2. Verify INSTAGRAM_ACCESS_TOKEN is fresh (expires)
3. Check Edge Functions logs
4. Ensure INSTAGRAM_PHONE_NUMBER_ID is correct

### High API costs

1. Reduce availability query frequency (caching enabled)
2. Shorter system prompts
3. Limit max_response_length
4. Filter which messages get AI processing

## Next Steps

1. ✓ Deploy edge functions
2. ✓ Configure environment variables
3. ✓ Set up Meta webhook
4. Send test DM to your business account
5. Monitor conversations in admin dashboard
6. Track conversion metrics
7. Refine AI system prompt based on interactions

## Support Resources

- [Meta WhatsApp API Docs](https://developers.facebook.com/docs/whatsapp)
- [Anthropic Claude Docs](https://docs.anthropic.com)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)
- [Your project logs](https://supabase.com/dashboard)

---

**Tip**: Start with a few test messages to verify the system works before announcing to customers.
