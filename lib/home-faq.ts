export type HomeFaq = {
  q: string
  a: string
}

/** Visible homepage FAQ copy. JSON-LD must use these strings unchanged. */
export const HOME_FAQS: HomeFaq[] = [
  {
    q: 'How do I find the best ramen near me right now?',
    a: 'Tap Find Ramen and RamenNearYou opens a nearby results page with the closest shops first, plus rating, hours, and directions on every card. The browser calculates distance on your device. If location is blocked or unavailable, enter a ZIP code or city instead. I\'m Feeling Lucky picks one nearby shop at random. For a statewide shortlist, use the Top 10 ramen restaurant lists on this homepage, then search that city when you are ready to go.',
  },
  {
    q: 'How does RamenNearYou rank the top 10 ramen restaurants in each state?',
    a: 'Each state list uses ramen shops from our directory. Permanently closed shops, unrated shops, and listings without a ramen signal in the name or categories stay off the list. We rank the rest with a review-weighted score: (rating times review count plus 4.2 times 20) divided by (review count plus 20). That pulls a thin rating toward 4.2 until the shop has enough reviews, so a 5.0 with one review does not outrank a well-reviewed 4.8. Ties go to the shop with more reviews. If a state has fewer than 10 eligible shops, we show every shop we have and do not invent extras.',
  },
  {
    q: 'What is the difference between tonkotsu, shoyu, miso, and shio ramen?',
    a: 'Tonkotsu is a cloudy pork-bone broth, usually rich and creamy, often served with chashu and a soft egg. Shoyu is a clearer soy-sauce broth with a savory, lighter body. Miso ramen seasons the bowl with fermented soybean paste, which tastes nutty and hearty. Shio is a salt-seasoned broth and is typically the lightest of the four. Noodles and toppings change from shop to shop, but the broth and tare are what usually define the style.',
  },
  {
    q: 'Which ramen style is best for first-time ramen eaters?',
    a: 'Shoyu is a friendly first bowl because the broth is clear, savory, and easy to understand. If you already like richer soups, tonkotsu is the other classic place to start. Ask for regular spice and a standard noodle firmness unless you already know you want extra-firm noodles. A neighborhood shop can usually explain the toppings and help you pick a bowl that matches how hungry you are.',
  },
  {
    q: 'What is spicy ramen or tantanmen, and how can I find spicy ramen near me?',
    a: 'Spicy ramen is a broad name for bowls finished with chili oil, spicy miso, or chile paste. Tantanmen is the Japanese take on dan dan noodles: sesame, chili, and often seasoned ground pork in a creamy, nutty broth. Tap Find Ramen to see nearby shops, then use the style filters on the results page when they are available, or search a city with words such as spicy ramen or tantanmen. Heat levels vary, so check the menu or ask the shop before you order.',
  },
  {
    q: 'Can I find vegan or vegetarian ramen at most ramen shops?',
    a: 'Not at most shops. Many ramen restaurants still build the broth from pork or chicken, even when the toppings look simple. A growing number of shops offer vegetable, mushroom, or miso bowls without meat, and some will leave off chashu or egg if you ask. After you find nearby shops, read the listing notes and confirm with the restaurant, because recipes and broth bases change.',
  },
  {
    q: 'Are there gluten-free ramen options near me?',
    a: 'Traditional ramen noodles are made with wheat, and the soy sauce in many tare seasonings usually contains wheat too. A few shops offer gluten-free noodles or rice noodles, but a busy ramen kitchen often has shared pots, strainers, and counters. Call ahead, ask about both the noodles and the broth, and do not assume a vegetable bowl is gluten-free.',
  },
  {
    q: 'What are the most common traditional ramen toppings?',
    a: 'Chashu is braised or seared pork belly or shoulder. Ajitama is a soy-marinated soft-boiled egg, often jammy in the center. Menma are seasoned bamboo shoots. Nori is toasted seaweed. Kikurage are wood-ear mushrooms with a light crunch. Scallions, corn, bean sprouts, and sesame seeds also show up often, depending on the shop and the style of broth.',
  },
  {
    q: 'How much does a bowl of authentic Japanese ramen typically cost in the US?',
    a: 'In most US cities, a standard bowl of authentic Japanese ramen often costs about $14 to $22 before tax and tip. Extra chashu, a seasoned egg, or a large size can raise the ticket, and many coastal cities sit at the top of that range. Lunch specials are common. Check the shop menu before you go, because prices change.',
  },
  {
    q: 'How do I find ramen restaurants open late near me?',
    a: 'Tap Find Ramen and read the hours on each nearby card. Open a card for the full weekly hours, and look for shops that stay open past dinner if you are eating late. Hours change, and some shops close the kitchen before the posted closing time, so confirm with the restaurant before you go, especially on holidays.',
  },
  {
    q: 'What makes authentic Japanese ramen different from instant ramen?',
    a: 'Instant ramen is a packaged noodle block with a seasoning packet, built for speed and shelf life. Authentic Japanese ramen is assembled to order: alkaline noodles, a simmered broth, a concentrated tare seasoning, and fresh toppings. The broth, noodle texture, and tare are what make a shop bowl taste different from a packet you cook at home.',
  },
  {
    q: 'Does ramen travel well for takeout or delivery?',
    a: 'Ramen is best eaten soon after it is cooked. Many shops pack the noodles and broth separately so the noodles do not go soft on the ride. If you order delivery, eat it quickly and expect a slightly softer noodle than you would get at the counter. Takeout from a nearby shop usually travels better than a long delivery across town.',
  },
]
