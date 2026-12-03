# Key decisions

I kept a log of 292 decisions while building Palet. These twelve shaped the product most.

1. **Words and art before photos.**
   On Today's Palet you see only a person's art, name, three hashtags and a similarity score. Photos, profile details and the full journal open only after both people pick each other.

2. **The AI reads. Code decides.**
   The model labels writing with keywords. Code draws the art, scores similarity and picks the match. The same input always gives the same result, so every picture and every match can be explained.

3. **A fixed list of 30 keywords, each backed by the user's own words.**
   The model can use only 30 keywords in six categories. Each keyword must quote the user's writing, and the server drops any keyword whose quote is not in the text.

4. **Three readings and a majority.**
   The journal is read three times at once. Only keywords that at least two of the three readings agree on are kept.

5. **No rejection from fictional people.**
   In the first plan, personas said yes by chance. I changed it so they always pick the user back. A study about calmer dating should not reject testers with people who do not exist.

6. **Six people a day.**
   Research found that 31 profiles already feel as overwhelming as 91 (Thomas, Binder and Matthes, 2026). Palet shows at most six people a day, and the similarity score is only a hint.

7. **The merged art stays a surprise.**
   Two people's art merges only after they match, as the background of their chat. It is never previewed before.

8. **The AI speaks as Palet, never as a person.**
   Code picks the shared topic. The AI writes one opening line, shown in Palet's own bubble and font.

9. **Testing changed the main screen.**
   Three of five testers read the swipe and heart as "choose this person", but they only previewed a mix of the two artworks. I removed the swipe, the heart and the mix, and put Not Now and Ask to Match at the bottom.

10. **Everyone's art shows their future plans.**
    For 28 of the 50 personas, the main brush covered the layer that shows future plans. Every artwork now gets a light watercolor base, so the rule works for everyone.

11. **Accessibility as the floor.**
    WCAG 2.2 AA as the minimum, 44 px touch targets, a pause button on all looping art, and one declared exception: the chat background moves for 10 seconds.

12. **No build tools.**
    Plain HTML, CSS and JavaScript, so anyone can run the app with one command and read every file.
