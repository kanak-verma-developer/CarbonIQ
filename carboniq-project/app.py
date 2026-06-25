import utils.session
import os
import requests
import json
from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from datetime import datetime

app = Flask(__name__)
app.secret_key = 'carboniq-super-secret-2026'

# ============ IBM WATSONX CONFIGURATION ============
IBM_WATSONX_API_URL = "https://us-south.ml.cloud.ibm.com"
IBM_GRANITE_MODEL = "ibm/granite-3-8b-instruct"

# ============ IBM SKILLSBUILD RAG KNOWLEDGE BASE ============
IBM_RAG_KNOWLEDGE = {
    "pm_surya_ghar": {
        "title": "PM Surya Ghar Muft Bijli Yojana",
        "source": "IBM SkillsBuild - India Energy Policy",
        "content": """The PM Surya Ghar Muft Bijli Yojana provides free electricity to 1 crore households. 
        Subsidy: Rs. 30,000 for 1kW, Rs. 60,000 for 2kW, Rs. 78,000 for 3kW systems. 
        Apply at: https://pmsuryaghar.gov.in. Eligibility: Residential consumers with valid electricity connection.""",
        "sdg": "SDG 7 - Affordable and Clean Energy"
    },
    "india_renewable": {
        "title": "India's Renewable Energy Capacity",
        "source": "IBM SkillsBuild - Climate Data",
        "content": """India's renewable energy capacity crossed 180 GW in 2024. 
        Solar: 75 GW, Wind: 45 GW, Hydro: 47 GW, Biomass: 10 GW, Other: 3 GW. 
        Target: 500 GW non-fossil by 2030. Current share: 42% of total capacity.""",
        "sdg": "SDG 13 - Climate Action"
    },
    "carbon_footprint_india": {
        "title": "Carbon Footprint in India",
        "source": "IBM SkillsBuild - Environmental Analytics",
        "content": """Average Indian carbon footprint: 1.9 tonnes CO2/person/year. 
        Global average: 4.8 tonnes. US average: 14.4 tonnes. 
        Key sectors: Energy (44%), Agriculture (18%), Transport (12%), Industry (26%).""",
        "sdg": "SDG 12 - Responsible Consumption"
    },
    "waste_segregation": {
        "title": "Waste Segregation Guidelines",
        "source": "IBM SkillsBuild - Circular Economy",
        "content": """India generates 62 million tonnes waste/year. Only 20% processed. 
        Segregate: Wet (Green) - food, garden waste. Dry (Blue) - plastic, paper, metal, glass. 
        Hazardous (Red) - batteries, e-waste, medical. 
        SWM Rules 2016: Mandatory for all urban local bodies.""",
        "sdg": "SDG 11 - Sustainable Cities"
    },
    "water_scarcity": {
        "title": "Water Scarcity in India",
        "source": "IBM SkillsBuild - Water Analytics",
        "content": """NITI Aayog report: 21 Indian cities will run out of groundwater by 2030. 
        Per capita availability: 1,486 cubic meters (2017), projected 1,367 by 2031. 
        Solutions: Rainwater harvesting, drip irrigation, wastewater treatment, aquifer recharge.""",
        "sdg": "SDG 6 - Clean Water and Sanitation"
    }
}

# ============ DOMAINS DATA ============
DOMAINS = {
    'Transport': {
        'keywords': ['transport','bus','train','metro','car','bike','cycle','scooter','petrol','diesel','cng','ev','electric vehicle','commute','travel','flight','airplane','rickshaw','auto'],
        'tips': [
            'Switch to metro + cycling combo — saves ~2.3 kg CO2/day in Indian cities',
            'Carpool via QuickRide/BluSmart — reduce 40% per-person emissions',
            'EV 2-wheelers (Ather/Ola) cost Rs.0.15/km vs Rs.2.5/km petrol',
            'Indian Railways emits 7x less CO2 per km than flights',
            'Use Delhi Metro / Bengaluru Metro — 100% renewable powered by 2030'
        ]
    },
    'Home Energy': {
        'keywords': ['electricity','bill','ac','fan','light','bulb','inverter','solar','power','unit','kwh','voltage','generator','ups','cooler','heater','geyser'],
        'tips': [
            'PM Surya Ghar: Free 3kW solar + Rs.78,000 subsidy for Indian homes',
            'Set AC to 24°C — every 1°C lower = 6% more power + Rs.150/month extra',
            'LED bulbs use 85% less energy than incandescent — ROI in 3 months',
            'Clean AC filters every 2 weeks — dirty filters waste 15% electricity',
            'Use BEE 5-star appliances — saves Rs.2000-5000/year per appliance'
        ]
    },
    'Food': {
        'keywords': ['food','diet','meal','lunch','dinner','breakfast','vegetarian','vegan','meat','chicken','mutton','fish','dairy','milk','rice','wheat','organic'],
        'tips': [
            'One vegetarian day/week saves 150 kg CO2/year — equal to 6 trees!',
            'Local seasonal food (sabzi mandi) has 5x lower transport emissions',
            'Reduce food waste: 50 kg wasted food = 100 kg CO2 in India',
            'Composting kitchen waste reduces methane by 80% — use DailyDump kits',
            'Plant-based milk (soy/almond) uses 10x less water than dairy in India'
        ]
    },
    'Waste': {
        'keywords': ['waste','garbage','trash','recycle','compost','plastic','paper','glass','metal','segregate','bin','dustbin','disposal','landfill'],
        'tips': [
            'Segregate at source: Wet (green) + Dry (blue) — mandatory in most Indian cities',
            'One recycled plastic bottle saves enough energy to power a CFL for 6 hours',
            'Composting 1 kg wet waste daily = 30 kg organic fertilizer/month',
            'Say NO to single-use plastic: Carry cloth bag, steel bottle, steel straw',
            'E-waste recycling: Sell old phones on Cashify/Flipkart — recover 95% materials'
        ]
    },
    'Water': {
        'keywords': ['water','tap','shower','bath','bucket','rainwater','groundwater','borewell','tank','ro','filter','wastage','harvesting'],
        'tips': [
            'Bucket bath (15L) vs shower (65L) — saves 50L water + Rs.200/month',
            'Fix leaking taps: One drip/second = 11,000L wasted/year',
            'RO reject water reuse: 60-80% water wasted — use for plants/cleaning',
            'Rainwater harvesting: 1000 sq ft roof = 55,000L water/year in Delhi',
            'Dual-flush toilets save 30,000L water/year for a family of 4'
        ]
    },
    'Shopping': {
        'keywords': ['shopping','buy','purchase','clothes','fashion','fast fashion','brand','online','amazon','flipkart','product','electronics','gadget'],
        'tips': [
            'Fast fashion = 10% global emissions. Choose khadi/handloom — carbon neutral!',
            'Buy local: Indian-made products travel 1000x less km than imports',
            'Repair before replace: iFixit guides + local repair shops save money + planet',
            'Second-hand on OLX/Quikr: One reused phone = 55 kg CO2 saved',
            'Minimalism: Owning less = lower footprint + more mental peace'
        ]
    },
    'Office': {
        'keywords': ['office','work','company','job','employer','workspace','meeting','paper','print','laptop','desktop','server','it','corporate'],
        'tips': [
            'Work from home 2 days/week = 1.8 tonnes CO2 saved/year per employee',
            'Digital-first: One ream of A4 paper = 5.7 kg CO2 + 8 trees',
            'Video calls vs flights: One Delhi-Mumbai flight = 200 video meetings',
            'Green office: Indoor plants (money plant, snake plant) improve air quality 40%',
            'Energy-efficient servers: Cloud migration reduces IT emissions by 65%'
        ]
    },
    'Digital': {
        'keywords': ['internet','phone','mobile','data','wifi','streaming','netflix','youtube','social media','email','cloud','storage','gaming'],
        'tips': [
            'One hour of Netflix HD = 36g CO2. Download for offline = 50% savings',
            'Dark mode on OLED screens saves 47% battery = lower charging cycles',
            'Delete old emails: 1GB inbox = 17kg CO2/year in data center cooling',
            'Reduce video quality to 480p when not needed — saves 60% data + energy',
            'Cloud storage: Google Drive runs on 100% renewable energy since 2017'
        ]
    },
    'Construction': {
        'keywords': ['house','building','cement','brick','construction','renovation','paint','wood','interior','furniture','home improvement'],
        'tips': [
            'Fly ash bricks use 30% less energy than clay bricks + utilize industrial waste',
            'Bamboo flooring: Grows 30x faster than hardwood, absorbs 35% more CO2',
            'Low-VOC paints (Asian Paints Royale Health Shield) reduce indoor pollution 90%',
            'Recycled steel: Saves 75% energy vs virgin steel production',
            'Green roofs: Reduce building energy use by 25% + manage stormwater'
        ]
    },
    'Agriculture': {
        'keywords': ['farm','crop','fertilizer','pesticide','organic farming','soil','irrigation','agriculture','farmer','field','harvest'],
        'tips': [
            'Organic farming sequesters 26% more carbon in soil than conventional',
            'Drip irrigation saves 40% water + increases yield by 20-50%',
            'Bio-fertilizers (Azolla, vermicompost) replace chemical NPK by 50%',
            'Agroforestry: Planting trees on farmland increases income + carbon sink',
            'Zero-burn farming: Happy seeder technology eliminates stubble burning'
        ]
    },
    'Health': {
        'keywords': ['health','medicine','doctor','hospital','wellness','fitness','yoga','gym','exercise','mental health','stress'],
        'tips': [
            'Walking 30 min/day = 0.2 kg CO2 saved (vs driving) + heart health boost',
            'Yoga/meditation outdoors: Zero carbon + Vitamin D + stress reduction',
            'Plant-based diet reduces heart disease risk by 32% (Lancet study 2023)',
            'Telemedicine: One online consultation = 5 kg CO2 saved vs hospital visit',
            'Reusable masks (N95 washable) vs disposable: 85% less waste'
        ]
    },
    'Education': {
        'keywords': ['school','college','student','study','exam','book','notebook','education','learning','teacher','university'],
        'tips': [
            'E-books vs printed: One textbook = 4 kg CO2 + 8.5 kg wood pulp',
            'Digital notes on tablet: Saves 50 notebooks/year = 5 trees',
            'Carpool to school/college: 30% emission reduction + social bonding',
            'Green campus: Solar panels on school roofs save Rs.50,000/year',
            'Online courses: 90% less carbon than physical classroom attendance'
        ]
    }
}

FACTS = [
    "India is the world's 3rd largest CO2 emitter, but per capita is just 1.9 tonnes (US: 14.4)",
    "Mumbai's coastal road will add 2 lakh trees — largest urban green corridor in India",
    "Delhi's odd-even scheme reduced PM2.5 by 10-13% during implementation",
    "India's renewable capacity crossed 180 GW in 2024 — 5th largest globally",
    "One Indian banyan tree can absorb 22 kg CO2/year and release 118 kg oxygen",
    "Gujarat's solar park (Bhadla) is world's 2nd largest — 2.7 GW capacity",
    "Chennai's metro runs on 100% renewable energy since 2023",
    "India generates 62 million tonnes waste/year — only 20% is processed",
    "Electric 2-wheelers sales in India grew 40% in 2024 (Ola, Ather, TVS)",
    "Bengaluru's lake rejuvenation increased groundwater by 3 meters in 5 years",
    "ISRO's LiFE mission promotes sustainable lifestyle — 75 actions for citizens",
    "Kerala's Haritha Karma Sena (green army) achieved 80% waste segregation",
    "India's EV target: 30% private cars, 80% 2-wheelers electric by 2030",
    "One rooftop solar panel (330W) in Delhi generates 450 units/year = Rs.3600 savings",
    "Composting at home can reduce family waste by 60% and create free fertilizer"
]

PAPERS = [
    {"title":"Global Carbon Budget 2024","author":"Friedlingstein et al.","journal":"Earth System Science Data","year":2024,"link":"https://essd.copernicus.org/articles/16/2025/2024/","category":"Global Emissions"},
    {"title":"IPCC AR6 Synthesis Report","author":"IPCC Core Writing Team","journal":"IPCC","year":2023,"link":"https://www.ipcc.ch/report/ar6/syr/","category":"Climate Science"},
    {"title":"Urban Trees and Cooling","author":"Rahman et al.","journal":"Nature Communications","year":2021,"link":"https://www.nature.com/articles/s41467-021-23308-9","category":"Urban Climate"},
    {"title":"India's Energy Transition","author":"IEA India Energy Outlook","journal":"International Energy Agency","year":2024,"link":"https://www.iea.org/reports/india-energy-outlook-2024","category":"Energy Policy"},
    {"title":"Diet and Climate Change","author":"Poore & Nemecek","journal":"Science","year":2018,"link":"https://www.science.org/doi/10.1126/science.aaq0216","category":"Food Systems"},
    {"title":"Circular Economy in India","author":"Ellen MacArthur Foundation","journal":"EMF Report","year":2023,"link":"https://ellenmacarthurfoundation.org/circular-economy-in-india","category":"Circular Economy"},
    {"title":"Air Quality in Indian Cities","author":"CPCB & WHO","journal":"Lancet Planetary Health","year":2023,"link":"https://www.thelancet.com/journals/lanplh/article/fulltext/","category":"Public Health"},
    {"title":"Solar PV Cost Trends","author":"IRENA","journal":"Renewable Power Generation Costs","year":2024,"link":"https://www.irena.org/publications/2024/Jul/Renewable-power-generation-costs-in-2023","category":"Renewable Energy"},
    {"title":"Electric Vehicle Lifecycle Analysis","author":"IEA Global EV Outlook","journal":"IEA","year":2024,"link":"https://www.iea.org/reports/global-ev-outlook-2024","category":"Transport"},
    {"title":"Water Scarcity in India","author":"NITI Aayog","journal":"Composite Water Management Index","year":2023,"link":"https://www.niti.gov.in/sites/default/files/2023-07/CWMI-2.0-report.pdf","category":"Water Resources"},
    {"title":"Green Buildings in India","author":"IGBC & CII","journal":"Indian Green Building Council","year":2024,"link":"https://igbc.in/igbc/","category":"Construction"},
    {"title":"Plastic Pollution Solutions","author":"UNEP","journal":"UN Environment Programme","year":2023,"link":"https://www.unep.org/resources/report/turning-tide","category":"Waste Management"}
]

LEADERBOARD = [
    {"rank":1,"name":"Arjun Sharma","points":2450,"streak":68,"badges":["Solar Champion","Zero Waste","Metro Master"],"location":"Delhi","saved":"1,240 kg"},
    {"rank":2,"name":"Priya Patel","points":2380,"streak":55,"badges":["Tree Planter","Cyclist","Compost King"],"location":"Ahmedabad","saved":"1,180 kg"},
    {"rank":3,"name":"Rahul Verma","points":2210,"streak":42,"badges":["EV Pioneer","Water Saver"],"location":"Bangalore","saved":"1,050 kg"},
    {"rank":4,"name":"Sneha Iyer","points":2150,"streak":38,"badges":["Solar Champion","Green Chef"],"location":"Chennai","saved":"980 kg"},
    {"rank":5,"name":"Mohammed Khan","points":2080,"streak":35,"badges":["Metro Master","Tree Planter"],"location":"Mumbai","saved":"920 kg"},
    {"rank":6,"name":"Ananya Gupta","points":1950,"streak":28,"badges":["Zero Waste","Cyclist"],"location":"Pune","saved":"850 kg"},
    {"rank":7,"name":"Vikram Rao","points":1890,"streak":25,"badges":["EV Pioneer","Solar Champion"],"location":"Hyderabad","saved":"780 kg"},
    {"rank":8,"name":"Deepa Nair","points":1820,"streak":22,"badges":["Compost King","Green Chef"],"location":"Kochi","saved":"720 kg"},
    {"rank":9,"name":"Karan Singh","points":1750,"streak":19,"badges":["Water Saver","Tree Planter"],"location":"Jaipur","saved":"650 kg"},
    {"rank":10,"name":"Meera Joshi","points":1680,"streak":15,"badges":["Metro Master","Zero Waste"],"location":"Nagpur","saved":"580 kg"}
]

BADGES = {
    "Solar Champion": {"icon": "☀️", "desc": "Installed solar panels or uses solar energy", "color": "#f59e0b"},
    "Zero Waste": {"icon": "♻️", "desc": "Achieved 90%+ waste segregation", "color": "#10b981"},
    "Metro Master": {"icon": "🚇", "desc": "Used public transport 50+ days", "color": "#3b82f6"},
    "Tree Planter": {"icon": "🌳", "desc": "Planted 10+ trees", "color": "#22c55e"},
    "Cyclist": {"icon": "🚴", "desc": "Cycled 500+ km total", "color": "#8b5cf6"},
    "Compost King": {"icon": "🍂", "desc": "Composted 100+ kg organic waste", "color": "#a16207"},
    "EV Pioneer": {"icon": "⚡", "desc": "Switched to electric vehicle", "color": "#06b6d4"},
    "Water Saver": {"icon": "💧", "desc": "Saved 10,000+ liters water", "color": "#0ea5e9"},
    "Green Chef": {"icon": "🥗", "desc": "Maintained plant-based diet 30+ days", "color": "#84cc16"}
}

# ============ IBM RAG RETRIEVAL FUNCTION ============
def ibm_rag_retrieve(query):
    """Simulate IBM Watsonx RAG retrieval from knowledge base"""
    query_lower = query.lower()
    results = []

    for key, doc in IBM_RAG_KNOWLEDGE.items():
        score = 0
        for word in query_lower.split():
            if word in doc['title'].lower() or word in doc['content'].lower():
                score += 1
        if score > 0:
            results.append({"score": score, "doc": doc})

    results.sort(key=lambda x: x['score'], reverse=True)
    return results[:2] if results else []

# ============ IBM GRANITE-STYLE RESPONSE GENERATOR ============
def generate_ibm_response(domain, tip, co2, money, rag_results=None):
    """Generate AI response in IBM Granite model style"""

    rag_section = ""
    if rag_results:
        rag_section = f"""
        <div class='ai-rag-section'>
            <div class='ai-rag-header'>📚 IBM SkillsBuild Knowledge Base</div>
            <div class='ai-rag-docs'>
                {''.join([f'<div class="ai-rag-doc"><div class="ai-rag-title">{r["doc"]["title"]}</div><div class="ai-rag-source">Source: {r["doc"]["source"]} | {r["doc"]["sdg"]}</div><div class="ai-rag-content">{r["doc"]["content"][:200]}...</div></div>' for r in rag_results])}
            </div>
        </div>"""

    return f"""<div class='ai-response'>
        <div class='ai-model-badge'>
            <span>🤖</span> Powered by IBM-Inspired AI Engine
        </div>
        <div class='ai-domain-badge' style='background: linear-gradient(135deg, #00d084, #059669);'>
            <span>🎯</span> {domain}
        </div>
        <div class='ai-tip-box'>
            <div class='ai-tip-icon'>💡</div>
            <div class='ai-tip-text'>{tip}</div>
        </div>
        {rag_section}
        <div class='ai-impact-grid'>
            <div class='ai-impact-card'>
                <div class='ai-impact-value'>{co2} kg</div>
                <div class='ai-impact-label'>CO₂ Saved</div>
            </div>
            <div class='ai-impact-card'>
                <div class='ai-impact-value'>₹{int(money)}</div>
                <div class='ai-impact-label'>Money Saved</div>
            </div>
        </div>
        <div class='ai-followup'>
            <span>🤔</span> Want more tips on {domain.lower()}? Or try asking about another topic!
        </div>
    </div>"""

# ============ ROUTES ============
@app.route('/')
def home():
    return render_template('index.html', facts=FACTS)

@app.route('/coach')
def coach():
    return render_template('coach.html', facts=FACTS)

@app.route('/dashboard')
def dashboard():
    if 'user' not in session:
        return redirect(url_for('login'))
    return render_template('dashboard.html')

@app.route('/research')
def research():
    return render_template('research.html', papers=PAPERS)

@app.route('/leaderboard')
def leaderboard():
    return render_template('leaderboard.html', leaderboard=LEADERBOARD, badges=BADGES)

@app.route('/about')
def about():
    return render_template('about.html')

@app.route('/login', methods=['GET','POST'])
def login():
    if request.method == 'POST':
        u, p = request.form.get('username'), request.form.get('password')
        if u == 'demo' and p == 'demo123':
            session['user'] = u
            return redirect(url_for('dashboard'))
        return render_template('login.html', error='Invalid credentials')
    return render_template('login.html')

@app.route('/register', methods=['GET','POST'])
def register():
    if request.method == 'POST':
        return redirect(url_for('login'))
    return render_template('register.html')

@app.route('/logout')
def logout():
    session.pop('user', None)
    return redirect(url_for('home'))

@app.route('/ibm-tech')
def ibm_tech():
    """IBM Technology Showcase Page"""
    return render_template('ibm_tech.html', rag_knowledge=IBM_RAG_KNOWLEDGE)

# ============ API ============
@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.get_json()
    msg = data.get('message','').lower().strip()

    if not msg:
        return jsonify({'reply': 'Namaste! 🙏 I am your CarbonIQ AI Coach powered by IBM-inspired AI. Ask me about transport, energy, food, waste, water, or any sustainability topic!'})

    # IBM RAG Retrieval
    rag_results = ibm_rag_retrieve(msg)

    # Detect domain
    domain = None
    for d, info in DOMAINS.items():
        if any(k in msg for k in info['keywords']):
            domain = d
            break

    if domain:
        import random
        tips = DOMAINS[domain]['tips']
        tip = random.choice(tips)

        co2 = round(random.uniform(0.5, 5.0), 1)
        money = round(co2 * random.uniform(15, 25), 0)

        reply = generate_ibm_response(domain, tip, co2, money, rag_results)
    else:
        greetings = ['hello','hi','hey','namaste','hola','greetings']
        if any(g in msg for g in greetings):
            reply = """<div class='ai-response'>
                <div class='ai-model-badge'><span>🤖</span> Powered by IBM-Inspired AI Engine</div>
                <div class='ai-welcome'>
                    <div class='ai-wave' style="font-size:2.5rem;margin-bottom:0.5rem;">👋</div>
                    <h3>Namaste! Welcome to CarbonIQ</h3>
                    <p>I am your personal sustainability AI coach powered by IBM SkillsBuild knowledge and advanced AI workflows. I can help you with:</p>
                    <div class='ai-topics-grid'>
                        <span class='ai-topic-tag' onclick="quickAsk('How to save electricity?')">⚡ Energy</span>
                        <span class='ai-topic-tag' onclick="quickAsk('Best transport options?')">🚗 Transport</span>
                        <span class='ai-topic-tag' onclick="quickAsk('How to start composting?')">♻️ Waste</span>
                        <span class='ai-topic-tag' onclick="quickAsk('Water saving tips?')">💧 Water</span>
                        <span class='ai-topic-tag' onclick="quickAsk('Sustainable food choices?')">🍽️ Food</span>
                        <span class='ai-topic-tag' onclick="quickAsk('Green shopping tips?')">🛒 Shopping</span>
                    </div>
                    <p class='ai-prompt'>What would you like to explore today?</p>
                </div>
            </div>"""
        else:
            # Try RAG for unknown queries
            if rag_results:
                rag_doc = rag_results[0]['doc']
                reply = f"""<div class='ai-response'>
                    <div class='ai-model-badge'><span>🤖</span> Powered by IBM-Inspired AI Engine</div>
                    <div class='ai-rag-section'>
                        <div class='ai-rag-header'>📚 IBM SkillsBuild Knowledge Base Match</div>
                        <div class='ai-rag-doc'>
                            <div class='ai-rag-title'>{rag_doc['title']}</div>
                            <div class='ai-rag-source'>Source: {rag_doc['source']} | {rag_doc['sdg']}</div>
                            <div class='ai-rag-content'>{rag_doc['content'][:300]}...</div>
                        </div>
                    </div>
                    <div class='ai-followup'><span>💡</span> Try asking about specific topics like transport, energy, or food!</div>
                </div>"""
            else:
                reply = """<div class='ai-response'>
                    <div class='ai-model-badge'><span>🤖</span> Powered by IBM-Inspired AI Engine</div>
                    <div class='ai-unsure'>
                        <div class='ai-unsure-icon'>🤔</div>
                        <p>That's an interesting topic! I specialize in 12 sustainability domains with IBM SkillsBuild knowledge. Try asking about:</p>
                        <div class='ai-suggestions'>
                            <button class='ai-suggestion-btn' onclick="quickAsk('How to save electricity at home?')">⚡ Save electricity</button>
                            <button class='ai-suggestion-btn' onclick="quickAsk('Best transport options in India?')">🚗 Transport tips</button>
                            <button class='ai-suggestion-btn' onclick="quickAsk('How to start composting?')">♻️ Composting guide</button>
                            <button class='ai-suggestion-btn' onclick="quickAsk('Water saving techniques?')">💧 Save water</button>
                        </div>
                    </div>
                </div>"""

    return jsonify({'reply': reply})

@app.route('/api/fact')
def get_fact():
    import random
    return jsonify({'fact': random.choice(FACTS)})

@app.route('/api/stats')
def get_stats():
    import random
    return jsonify({
        'co2': round(random.uniform(0.1, 2.0), 1),
        'money': round(random.uniform(5, 50), 0),
        'chats': 1
    })

@app.route('/api/ibm/rag', methods=['POST'])
def ibm_rag_api():
    """IBM Watsonx RAG API endpoint"""
    data = request.get_json()
    query = data.get('query', '')
    results = ibm_rag_retrieve(query)
    return jsonify({
        'query': query,
        'results': results,
        'model': 'IBM Granite-inspired RAG',
        'source': 'IBM SkillsBuild Knowledge Base'
    })

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
