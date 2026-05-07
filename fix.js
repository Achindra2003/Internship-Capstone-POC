const fs = require('fs');
const file = 'src/screens/ContextQuestionsScreen.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  'showFeedback(Applied:  contractor rates + logistics index);',
  'showFeedback(`Applied: ${city} contractor rates + logistics index`);'
);

content = content.replace(
  'showFeedback(Priority queued:  spatial footprint);',
  'showFeedback(`Priority queued: ${item} spatial footprint`);'
);

content = content.replace(
  'key={desc-}',
  'key={`desc-${questionIndex}`}'
);

fs.writeFileSync(file, content);
